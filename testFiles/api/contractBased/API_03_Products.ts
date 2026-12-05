import { test, expect, APIRequestContext } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { buildBrandPayload, buildCategoryPayload, buildProductPayload } from "@testdata/apiData";
import type { Brand, Category, Paginated, Product, ProductPayload } from "@interfaces";
import { getUser } from "../../../Users";

/**
 * ProductsApiSuite - CRUD of /products
 *
 * given an admin access token, plus a brand, a category and an image that every product needs
 * when creating, reading (list and by id), updating (PUT / PATCH) and deleting products
 * then every change must be visible through a follow-up GET, and DELETE must be refused without a valid token
 */
export function ProductsApiSuite() {

    const apiManager = new ApiManager();
    let accessToken: string;
    let brand: Brand;
    let category: Category;
    let imageId: string;
    let createdProductIds: string[] = [];

    /* Setup for tests that need an existing product: creates one and remembers it for the cleanup in afterAll */
    async function createProductForTest(request: APIRequestContext): Promise<Product> {
        const response = await apiManager.products().createProduct(request, buildProductPayload(brand.id, category.id, imageId));
        expect(response.status()).toBe(201);

        const { id } = await response.json();
        createdProductIds.push(id);

        const getResponse = await apiManager.products().getProductById(request, id);
        return getResponse.json();
    }

    test.beforeAll('Log in as admin and create the brand, category and image a product needs', async ({ request }) => {
        const admin = getUser("admin_user_1");
        accessToken = await apiManager.getApiAccessToken(admin.userName, admin.password, request);

        const brandResponse = await apiManager.brands().createBrand(request, buildBrandPayload());
        expect(brandResponse.status()).toBe(201);
        brand = await brandResponse.json();

        const categoryResponse = await apiManager.categories().createCategory(request, buildCategoryPayload());
        expect(categoryResponse.status()).toBe(201);
        category = await categoryResponse.json();

        const imagesResponse = await apiManager.products().getImages(request);
        expect(imagesResponse.status()).toBe(200);
        const images: { id: string }[] = await imagesResponse.json();
        imageId = images[0].id;
    });

    /* Products first, then the brand and category they point to. An id a test already deleted answers 404, which is not asserted */
    test.afterAll('Delete the products, brand and category created by the tests', async ({ request }) => {
        for (const productId of createdProductIds) {
            await apiManager.products().deleteProduct(request, accessToken, productId);
        }
        createdProductIds = [];

        await apiManager.brands().deleteBrand(request, accessToken, brand.id);
        await apiManager.categories().deleteCategory(request, accessToken, category.id);
    });

    test.describe("Products - /products", () => {

        test("POST /products creates a product", async ({ request }) => {
            const payload = buildProductPayload(brand.id, category.id, imageId);

            const response = await apiManager.products().createProduct(request, payload);
            expect(response.status()).toBe(201);

            const created: Product = await response.json();
            createdProductIds.push(created.id);
            expect(created).toMatchObject({
                name: payload.name,
                description: payload.description,
                price: payload.price,
                is_rental: payload.is_rental,
                is_location_offer: payload.is_location_offer,
                co2_rating: payload.co2_rating,
            });

            await test.step("The product is stored with its brand, category and image", async () => {
                const getResponse = await apiManager.products().getProductById(request, created.id);
                expect(getResponse.status()).toBe(200);

                const stored: Product = await getResponse.json();
                expect(stored.name).toBe(payload.name);
                expect(stored.brand.id).toBe(brand.id);
                expect(stored.category.id).toBe(category.id);
                expect(stored.product_image.id).toBe(imageId);
            });
        });

        test("POST /products with no fields is rejected with the missing fields", async ({ request }) => {
            const response = await apiManager.products().createProduct(request, {} as ProductPayload);

            expect(response.status()).toBe(422);
            const errors = await response.json();
            for (const field of ["name", "price", "category_id", "brand_id", "product_image_id"]) {
                expect(errors).toHaveProperty(field);
            }
        });

        test("GET /products?by_brand lists the products of a brand, including a new one", async ({ request }) => {
            const product = await createProductForTest(request);

            const response = await apiManager.products().getProducts(request, { by_brand: brand.id });
            expect(response.status()).toBe(200);

            const page: Paginated<Product> = await response.json();
            expect(page.current_page).toBe(1);
            expect(page.total).toBeGreaterThanOrEqual(1);
            expect(page.data.map(item => item.id)).toContain(product.id);
        });

        test("GET /products/{id} returns the product", async ({ request }) => {
            const product = await createProductForTest(request);

            const response = await apiManager.products().getProductById(request, product.id);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual(product);
            expect(product).toMatchObject({
                id: expect.any(String),
                name: expect.any(String),
                price: expect.any(Number),
                brand: { id: brand.id },
                category: { id: category.id },
            });
        });

        test("GET /products/{id} for an unknown id returns 404", async ({ request }) => {
            const response = await apiManager.products().getProductById(request, "does-not-exist");
            expect(response.status()).toBe(404);
        });

        test("PUT /products/{id} replaces the product", async ({ request }) => {
            const product = await createProductForTest(request);
            const newValues = buildProductPayload(brand.id, category.id, imageId, { price: 99.99, is_rental: true });

            const response = await apiManager.products().updateProduct(request, product.id, newValues);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The new values are stored", async () => {
                const getResponse = await apiManager.products().getProductById(request, product.id);
                expect(await getResponse.json()).toMatchObject({
                    id: product.id,
                    name: newValues.name,
                    price: newValues.price,
                    is_rental: true,
                });
            });
        });

        test("PATCH /products/{id} changes only the field that is sent", async ({ request }) => {
            const product = await createProductForTest(request);

            const response = await apiManager.products().patchProduct(request, product.id, { price: 25 });
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The price changed and the name did not", async () => {
                const getResponse = await apiManager.products().getProductById(request, product.id);
                expect(await getResponse.json()).toMatchObject({ id: product.id, name: product.name, price: 25 });
            });
        });

        test("DELETE /products/{id} removes the product", async ({ request }) => {
            const product = await createProductForTest(request);

            const response = await apiManager.products().deleteProduct(request, accessToken, product.id);
            expect(response.status()).toBe(204);

            await test.step("The product is gone", async () => {
                const getResponse = await apiManager.products().getProductById(request, product.id);
                expect(getResponse.status()).toBe(404);
            });
        });

        test("DELETE /products/{id} with an invalid token is rejected and keeps the product", async ({ request }) => {
            const product = await createProductForTest(request);

            const response = await apiManager.products().deleteProduct(request, "not-a-real-token", product.id);
            expect(response.status()).toBe(401);

            await test.step("The product still exists", async () => {
                const getResponse = await apiManager.products().getProductById(request, product.id);
                expect(getResponse.status()).toBe(200);
            });
        });
    });
}
