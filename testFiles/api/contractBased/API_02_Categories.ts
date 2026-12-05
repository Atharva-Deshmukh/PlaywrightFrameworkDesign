import { test, expect, APIRequestContext } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { buildCategoryPayload } from "@testdata/apiData";
import type { Category } from "@interfaces";
import { getUser } from "../../../Users";

/**
 * CategoriesApiSuite - CRUD of /categories
 *
 * given an admin access token obtained once through the API
 * when creating (with and without a parent), reading, updating (PUT / PATCH) and deleting categories
 * then every change must be visible through a follow-up GET, and DELETE must be refused without a valid token
 */
export function CategoriesApiSuite() {

    const apiManager = new ApiManager();
    let accessToken: string;
    let createdCategoryIds: string[] = [];

    /* Setup for tests that need an existing category: creates one and remembers it for the cleanup in afterAll */
    async function createCategoryForTest(request: APIRequestContext, parentId: string | null = null): Promise<Category> {
        const response = await apiManager.categories().createCategory(request, buildCategoryPayload({ parent_id: parentId }));
        expect(response.status()).toBe(201);

        const category: Category = await response.json();
        createdCategoryIds.push(category.id);
        return category;
    }

    test.beforeAll('Log in as admin', async ({ request }) => {
        const admin = getUser("admin_user_1");
        accessToken = await apiManager.getApiAccessToken(admin.userName, admin.password, request);
    });

    /* Newest first, so a sub category is deleted before its parent. An id a test already deleted answers 404, which is not asserted */
    test.afterAll('Delete the categories created by the tests', async ({ request }) => {
        for (const categoryId of [...createdCategoryIds].reverse()) {
            await apiManager.categories().deleteCategory(request, accessToken, categoryId);
        }
        createdCategoryIds = [];
    });

    test.describe("Categories - /categories", () => {

        test("POST /categories creates a category", async ({ request }) => {
            const payload = buildCategoryPayload();

            const response = await apiManager.categories().createCategory(request, payload);
            expect(response.status()).toBe(201);

            const created: Category = await response.json();
            createdCategoryIds.push(created.id);
            expect(created).toMatchObject({ ...payload });
            expect(created.id).toBeTruthy();

            await test.step("The category can be read back", async () => {
                const getResponse = await apiManager.categories().getCategoryById(request, created.id);
                expect(getResponse.status()).toBe(200);
                expect(await getResponse.json()).toMatchObject({ id: created.id, name: payload.name, slug: payload.slug });
            });
        });

        test("POST /categories with a parent creates a sub category under it", async ({ request }) => {
            const parent = await createCategoryForTest(request);
            const child = await createCategoryForTest(request, parent.id);
            expect(child.parent_id).toBe(parent.id);

            await test.step("The parent lists the sub category", async () => {
                const response = await apiManager.categories().getCategoryById(request, parent.id);
                const parentWithChildren: Category = await response.json();

                expect(parentWithChildren.sub_categories?.map(sub => sub.id)).toContain(child.id);
            });
        });

        test("POST /categories with a slug that already exists is rejected", async ({ request }) => {
            const existing = await createCategoryForTest(request);

            const response = await apiManager.categories().createCategory(request, buildCategoryPayload({ slug: existing.slug }));
            expect(response.status()).toBe(409);
            expect(await response.json()).toHaveProperty("slug");
        });

        test("POST /categories with empty fields is rejected with the missing fields", async ({ request }) => {
            const response = await apiManager.categories().createCategory(request, { name: "", slug: "" });

            expect(response.status()).toBe(422);
            const errors = await response.json();
            expect(errors).toHaveProperty("name");
            expect(errors).toHaveProperty("slug");
        });

        test("GET /categories lists the categories, including a new one", async ({ request }) => {
            const category = await createCategoryForTest(request);

            const response = await apiManager.categories().getCategories(request);
            expect(response.status()).toBe(200);

            const categories: Category[] = await response.json();
            expect(Array.isArray(categories)).toBe(true);
            expect(categories.map(item => item.id)).toContain(category.id);
            for (const item of categories) {
                expect(item).toMatchObject({ id: expect.any(String), name: expect.any(String), slug: expect.any(String) });
            }
        });

        test("GET /categories/tree/{id} returns the category", async ({ request }) => {
            const category = await createCategoryForTest(request);

            const response = await apiManager.categories().getCategoryById(request, category.id);
            expect(response.status()).toBe(200);
            expect(await response.json()).toMatchObject({ id: category.id, name: category.name, slug: category.slug, parent_id: null });
        });

        test("GET /categories/tree/{id} for an unknown id returns 404", async ({ request }) => {
            const response = await apiManager.categories().getCategoryById(request, "does-not-exist");
            expect(response.status()).toBe(404);
        });

        test("PUT /categories/{id} replaces the name and the slug", async ({ request }) => {
            const category = await createCategoryForTest(request);
            const newValues = buildCategoryPayload();

            const response = await apiManager.categories().updateCategory(request, category.id, newValues);
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The new values are stored", async () => {
                const getResponse = await apiManager.categories().getCategoryById(request, category.id);
                expect(await getResponse.json()).toMatchObject({ id: category.id, name: newValues.name, slug: newValues.slug });
            });
        });

        test("PATCH /categories/{id} changes only the field that is sent", async ({ request }) => {
            const category = await createCategoryForTest(request);
            const newName = `${category.name} (patched)`;

            const response = await apiManager.categories().patchCategory(request, category.id, { name: newName });
            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ success: true });

            await test.step("The name changed and the slug did not", async () => {
                const getResponse = await apiManager.categories().getCategoryById(request, category.id);
                expect(await getResponse.json()).toMatchObject({ id: category.id, name: newName, slug: category.slug });
            });
        });

        test("DELETE /categories/{id} removes the category", async ({ request }) => {
            const category = await createCategoryForTest(request);

            const response = await apiManager.categories().deleteCategory(request, accessToken, category.id);
            expect(response.status()).toBe(204);

            await test.step("The category is gone", async () => {
                const getResponse = await apiManager.categories().getCategoryById(request, category.id);
                expect(getResponse.status()).toBe(404);
            });
        });

        test("DELETE /categories/{id} with an invalid token is rejected and keeps the category", async ({ request }) => {
            const category = await createCategoryForTest(request);

            const response = await apiManager.categories().deleteCategory(request, "not-a-real-token", category.id);
            expect(response.status()).toBe(401);

            await test.step("The category still exists", async () => {
                const getResponse = await apiManager.categories().getCategoryById(request, category.id);
                expect(getResponse.status()).toBe(200);
            });
        });
    });
}
