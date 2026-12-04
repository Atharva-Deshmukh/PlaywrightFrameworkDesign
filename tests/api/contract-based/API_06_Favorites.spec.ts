import { test } from "@playwright/test";
import { FavoritesApiSuite } from "@testFiles/api/API_06_Favorites";

test.describe("API_06_Favorites", async () => {
    FavoritesApiSuite();
});
