import { BaseAPI } from "@pages/api/baseApi";
import { BrandsApi } from "@pages/api/brandsApi";
import { CartsApi } from "@pages/api/cartsApi";
import { CategoriesApi } from "@pages/api/categoriesApi";
import { FavoritesApi } from "@pages/api/favoritesApi";
import { InvoicesApi } from "@pages/api/invoicesApi";
import { PostcodeApi } from "@pages/api/postcodeApi";
import { ProductsApi } from "@pages/api/productsApi";
import { ReportsApi } from "@pages/api/reportsApi";
import { UsersApi } from "@pages/api/usersApi";

/*  Single entry point for the API tests, the same idea as PageManager for the UI: a suite creates one
    ApiManager, logs in once with getApiAccessToken (inherited from BaseAPI) and asks for the resource
    it needs. Each resource class is built on first use, then reused.

        const apiManager = new ApiManager();
        apiManager.brands().createBrand(request, payload)
*/
export class ApiManager extends BaseAPI {

	private _brands?: BrandsApi;
	private _carts?: CartsApi;
	private _categories?: CategoriesApi;
	private _favorites?: FavoritesApi;
	private _invoices?: InvoicesApi;
	private _postcode?: PostcodeApi;
	private _products?: ProductsApi;
	private _reports?: ReportsApi;
	private _users?: UsersApi;

	brands(): BrandsApi {
		return this._brands ??= new BrandsApi();
	}

	carts(): CartsApi {
		return this._carts ??= new CartsApi();
	}

	categories(): CategoriesApi {
		return this._categories ??= new CategoriesApi();
	}

	favorites(): FavoritesApi {
		return this._favorites ??= new FavoritesApi();
	}

	invoices(): InvoicesApi {
		return this._invoices ??= new InvoicesApi();
	}

	postcode(): PostcodeApi {
		return this._postcode ??= new PostcodeApi();
	}

	products(): ProductsApi {
		return this._products ??= new ProductsApi();
	}

	reports(): ReportsApi {
		return this._reports ??= new ReportsApi();
	}

	users(): UsersApi {
		return this._users ??= new UsersApi();
	}
}
