import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import { queryClient } from "./config/query-client";
import { AuthProvider } from "./features/auth/contexts/auth-context";
import { getRouter } from "./router";

const router = getRouter();

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error("Elemento raiz não encontrado");

if (!rootElement.innerHTML) {
	const root = ReactDOM.createRoot(rootElement);
	root.render(
		<QueryClientProvider client={queryClient}>
			<AuthProvider>
				<RouterProvider router={router} />
			</AuthProvider>
		</QueryClientProvider>,
	);
}
