import { test, expect } from "@fixtures";
import {
    PURCHASE_ITEMS,
    CHECKOUT_STEPS,
    CHECKOUT_STEP_LABELS,
    CASH_ON_DELIVERY,
    PAYMENT_SUCCESS_MESSAGE,
    ORDER_CONFIRMATION_PATTERN,
    buildPuneBillingAddress,
} from "@testdata/checkoutData";
import { getUser } from "../../Users";

/**
 * E2E_ProductPurchaseWorkflows
 *
 * given an admin user's auth state has already been restored and the user is on the home page
 * when purchasing a Hand Tools and a Power Tools product (quantity 1 each) with cash on delivery
 * then
 *   1. each product should be added to the cart from its category page and the navbar badge should count up (1, then 2)
 *   2. the checkout page should list both items with the right quantity, unit price and a correct total
 *   3. the Sign in step should recognise the user as already logged in
 *   4. a Pune billing address should be accepted
 *   5. the payment should succeed and the order should be confirmed
 */
export function E2E_ProductPurchaseWorkflows() {

    test.beforeEach('Navigate to home page', async ({ pageManager_AdminUser }) => {
        await pageManager_AdminUser.homePage().navigateToHome();
    });

    test('Product purchase workflow', async ({ pageManager_AdminUser }) => {
        const homePage = pageManager_AdminUser.homePage();
        const productPage = pageManager_AdminUser.productPage();
        const checkoutPage = pageManager_AdminUser.checkoutPage();
        const navbar = homePage.navbar;

        // Unit prices as shown on each product page, to compare against the cart later
        const expectedPrices = new Map<string, number>();

        await test.step('Add products to the cart from their category pages', async () => {
            for (const [index, item] of PURCHASE_ITEMS.entries()) {
                // The first product starts from the home page; later ones return home via the navbar first
                if (index > 0) {
                    await navbar.clickHome();
                    await homePage.verifyHomePageIsReached();
                }

                await navbar.selectCategory(item.category);
                await homePage.verifyProductCardsLoaded();
                await homePage.openProductByName(item.name);

                await productPage.verifyProductPageIsReached();
                await productPage.verifyProductNameContains(item.name);
                expectedPrices.set(item.name, await productPage.getUnitPrice());

                await productPage.addToCart(item.quantity);
                await navbar.verifyCartBadgeCount(index + 1);
            }
        });

        await test.step('Open the cart and verify items, quantities and total', async () => {
            await navbar.openCart();
            await checkoutPage.verifyCheckoutPageIsReached();
            await checkoutPage.verifyStepsIndicator(CHECKOUT_STEP_LABELS, CHECKOUT_STEPS.CART);

            const lines = await checkoutPage.getCartLines();
            expect(lines, 'number of cart lines').toHaveLength(PURCHASE_ITEMS.length);

            for (const item of PURCHASE_ITEMS) {
                const line = lines.find(l => l.name.includes(item.name));
                expect(line, `${item.name} is missing in the cart`).toBeDefined();
                expect(line!.quantity, `${item.name} quantity`).toBe(item.quantity);
                expect(line!.unitPrice, `${item.name} unit price`).toBe(expectedPrices.get(item.name));
                expect(line!.linePrice, `${item.name} line price`).toBeCloseTo(line!.unitPrice * line!.quantity, 2);
            }

            const expectedTotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
            expect(await checkoutPage.getCartTotal(), 'cart total').toBeCloseTo(expectedTotal, 2);

            await checkoutPage.proceedFromCart();
        });

        await test.step('Sign in step: verify the user is already logged in', async () => {
            await checkoutPage.            verifyStepsIndicator(CHECKOUT_STEP_LABELS, CHECKOUT_STEPS.SIGN_IN);
                        await checkoutPage.verifyAlreadyLoggedIn(getUser('admin_user_1'));
            await checkoutPage.proceedFromSignIn();
        });

        await test.step('Fill the billing address', async () => {
            await checkoutPage.verifyStepsIndicator(CHECKOUT_STEP_LABELS, CHECKOUT_STEPS.BILLING_ADDRESS);
            await checkoutPage.fillBillingAddress(buildPuneBillingAddress());
            await checkoutPage.proceedFromBilling();
        });

        await test.step('Pay with cash on delivery and confirm the order', async () => {
            await checkoutPage.verifyStepsIndicator(CHECKOUT_STEP_LABELS, CHECKOUT_STEPS.PAYMENT);
            await checkoutPage.selectPaymentMethod(CASH_ON_DELIVERY);
            await checkoutPage.checkPayment();
            await checkoutPage.verifyPaymentSuccessful(PAYMENT_SUCCESS_MESSAGE);
            await checkoutPage.confirmOrder();
            await checkoutPage.verifyOrderConfirmed(ORDER_CONFIRMATION_PATTERN);
        });
    });
}
