import { test } from "@playwright/test";
import { UsersApiSuite } from "@testFiles/API_04_Users";

test.describe("API_04_Users", async () => {
    UsersApiSuite();
});
