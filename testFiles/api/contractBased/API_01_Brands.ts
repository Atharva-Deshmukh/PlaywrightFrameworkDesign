import { test, expect, APIRequestContext } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { buildBrandPayload } from "@testdata/apiData";
import type { Brand } from "@interfaces";
import { getUser } from "../../../Users";

/**
 * BrandsApiSuite - CRUD of /brands
 *
 * given an admin access token obtained once through the API
 * when creating, reading, updating (PUT / PATCH) and deleting brands
 * then every change must be visible through a follow-up GET, and DELETE must be refused without a valid token
 */
export function BrandsApiSuite() {

    const apiManager = new ApiManager();
    let accessToken: string;
    let createdBrandIds: string[] = [];

    /* Setup for tests that need an existing brand: creates one and remembers it for the cleanup in afterAll */
    async function createBrandForTest(request: APIRequestContext): Promise<Brand> {
        const response = await apiManager.brands().createBrand(request, buildBrandPayload());
        expect(response.status()).toBe(201);

        const brand: Brand = await response.json();
        createdBrandIds.push(brand.id);
        return brand;
    }

    test.beforeAll('Log in as admin', async ({ request }) => {
        const admin = getUser("admin_user_1");
        accessToken = await apiManager.getApiAccessToken(admin.userName, admin.password, request);
    });

    /* Deleting an id that a test already deleted answers 404, which is fine and not asserted */
    test.afterAll('Delete the brands created by the tests', async ({ request }) => {
        for (const brandId of createdBrandIds) {
            await apiManager.brands().deleteBrand(request, accessToken, brandId);
        }
        createdBrandIds = [];
    });

    test.describe("Brands - /brands", () => {

        test("POST /brands creates a brand", async ({ request }) => {
            const payload = buildBrandPayload();

            const response = await apiManager.brands().createBrand(request, payload);
            expect(response.status()).toBe(201);

            const created: Brand = await response.json();
            createdBrandIds.push(created.id);
            expect(created).toMatchObject({ ...payload });
            expect(created.id).toBeTruthy();

            await test.step("The brand can be read back", async () => {
                const getResponse = await apiManager.brands().getBrandById(request, created.id);
                expect(getResponse.status()).toBe(200);
                expect(await getResponse.json()).toEqual(created);
            });
        });

        test("POST /brands with a slug that already exists is rejected", async ({ request }) => {
            const existing = await createBrandForTest(request);

            const response = await apiManager.brands().createBrand(request, buildBrandPayload({ slug: existing.slug }));
            expect(response.status()).toBe(409);
            expect(await response.json()).toHaveProperty("slug");
        });

        test("POST /brands with empty fields is rejected with the missing fields", async ({ request }) => {
            const response = await apiManager.brands().createBrand(request, { name: "", slug: "" });

            expect(response.status()).toBe(422);
            const errors = await response.json();
            expect(errors).toHaveProperty("name");
            expect(errors).toHaveProperty("slug");
        });

        test("GET /brands lists the brands, including a new one", async ({ request }) => {
            const brand = await createBrandForTest(request);

            const response = await apiManager.brands().getBrands(request);
            expect(response.status()).toBe(200);

            const brands: Brand[] = await response.json();
            expect(Array.isArray(brands)).toBe(true);
            expect(brands).toContainEqual(brand);
            for (const item of brands) {
                expect(item).toEqual({ id: expect.any(String), name: expect.any(String), slug: expect.any(String) });
            }
        });

        test("GET /brands/{id} returns the brand", async ({ request }) => {
            const brand = await createBrandForTest(request);

            const response = await apiManager.brands().getBrandById(request, brand.id);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual(brand);
        });

        test("GET /brands/{id} for an unknown id returns 404", async ({ request }) => {
            const response = await apiManager.brands().getBrandById(request, "does-not-exist");
            expect(response.status()).toBe(404);
        });

        test("PUT /brands/{id} replaces the name and the slug", async ({ request }) => {
            const brand = await createBrandForTest(request);
            const newValues = buildBrandPayload();

            const response = await apiManager.brands().updateBrand(request, brand.id, newValues);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The new values are stored", async () => {
                const getResponse = await apiManager.brands().getBrandById(request, brand.id);
                expect(await getResponse.json()).toEqual({ id: brand.id, ...newValues });
            });
        });

        test("PATCH /brands/{id} changes only the field that is sent", async ({ request }) => {
            const brand = await createBrandForTest(request);
            const newName = `${brand.name} (patched)`;

            const response = await apiManager.brands().patchBrand(request, brand.id, { name: newName });
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The name changed and the slug did not", async () => {
                const getResponse = await apiManager.brands().getBrandById(request, brand.id);
                expect(await getResponse.json()).toEqual({ ...brand, name: newName });
            });
        });

        test("DELETE /brands/{id} removes the brand", async ({ request }) => {
            const brand = await createBrandForTest(request);

            const response = await apiManager.brands().deleteBrand(request, accessToken, brand.id);
            expect(response.status()).toBe(204);

            await test.step("The brand is gone", async () => {
                const getResponse = await apiManager.brands().getBrandById(request, brand.id);
                expect(getResponse.status()).toBe(404);
            });
        });

        test("DELETE /brands/{id} with an invalid token is rejected and keeps the brand", async ({ request }) => {
            const brand = await createBrandForTest(request);

            const response = await apiManager.brands().deleteBrand(request, "not-a-real-token", brand.id);
            expect(response.status()).toBe(401);

            await test.step("The brand still exists", async () => {
                const getResponse = await apiManager.brands().getBrandById(request, brand.id);
                expect(getResponse.status()).toBe(200);
            });
        });
    });
}
