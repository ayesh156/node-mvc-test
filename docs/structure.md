# Project Structure & Architecture Guide

## 1. Project Overview

This project demonstrates how to combine **Node.js + Express**, **Vite**, and **React** using the **MVC (Model-View-Controller)** pattern with **Server-Side Rendering (SSR)** and **Client-Side Hydration**.

### Key Concepts in Plain English

- **MVC (Model-View-Controller)**:
  - **Model** (`models/productModel.js`): Holds and retrieves the application data (the list of travel packages).
  - **View** (`index.html`, `src/App.jsx`, `src/entry-server.jsx`): Renders the HTML and React UI that the user sees.
  - **Controller** (`controllers/productController.js`): Receives requests from routes, asks the Model for data, passes that data to the View, and sends back the completed HTML response.
- **Server-Side Rendering (SSR)**:
  - Instead of sending an empty `<div id="root"></div>` and waiting for JavaScript to build the page in the browser, the server runs React (`renderToString`) and sends a complete HTML page. This makes the page load faster and allows search engines (SEO) to read the full content immediately.
- **Client-Side Hydration**:
  - Once the browser displays the server-rendered HTML, it loads `src/entry-client.jsx` and calls `hydrateRoot`. React attaches event listeners (such as clicking the **Interested** button) to the existing HTML without redrawing the page from scratch.

### Tech Stack (`package.json`)

| Package / Tool | Version | Role |
| --- | --- | --- |
| `express` | `^5.3.0` | HTTP web server and routing |
| `react` | `^19.3.1` | UI component library (used on both server and client) |
| `react-dom` | `^19.3.1` | Server rendering (`react-dom/server`) and client hydration (`react-dom/client`) |
| `vite` | `^8.4.4` (dev) | Dev middleware, JSX/ESM bundling, and SSR/client production builds |
| `@vitejs/plugin-react` | `^6.3.1` (dev) | Enables React JSX transformation in Vite |
| Node.js ES Modules | `"type": "module"` | Enables `import` / `export` syntax across all `.js` and `.jsx` files |

---

## 2. Folder & File Structure

```text
node-mvc-test/
├── .gitignore                        # Ignores node_modules and dist build output
├── index.html                        # HTML shell template with SSR placeholders
├── package.json                      # Project metadata, dependencies, and npm scripts
├── server.js                         # Local Express server (Vite middleware in dev, static assets in prod)
├── vercel.json                       # Vercel deployment config (build, static output, serverless rewrites)
├── vite.config.js                    # Vite config enabling the React plugin
├── api/
│   └── index.js                      # Vercel serverless Express entry point
├── controllers/
│   └── productController.js          # Handles product requests, SSR rendering, and HTML placeholder injection
├── docs/
│   └── structure.md                  # This documentation file
├── models/
│   └── productModel.js               # In-memory product catalog and lookup helper
├── routes/
│   └── productRoutes.js              # Maps "/" and "/product/:id" URLs to ProductController
└── src/
    ├── App.jsx                       # Shared React UI component (product details + "Interested" counter)
    ├── entry-client.jsx              # Browser entry point that hydrates the SSR HTML
    └── entry-server.jsx              # Server entry point that renders App to an HTML string
```

---

## 3. File-by-File & Function-by-Function Guide

### `server.js`
- **Role / Layer**: Server
- **Purpose**: Starts the local Express server on port `3000`, attaches Vite in development or static file serving in production, and mounts the product routes.
- **Imports & Exports**: Imports `express`, `productRoutes` from `./routes/productRoutes.js`, and dynamically imports `createServer` from `vite` in dev mode. Exports nothing (runs `startServer()` directly).
- **Functions / Sections Explained**:
  - `startServer()`:
    - **Inputs**: None.
    - **Steps**:
      1. Creates an Express app (`express()`).
      2. Checks `isProd` (`process.env.NODE_ENV === "production"`).
      3. In **dev mode** (`!isProd`), creates a Vite server with `server: { middlewareMode: true }` and `appType: "custom"`, mounts `vite.middlewares`, and stores the `vite` instance on `app.set("vite", vite)` so the controller can use it.
      4. In **production mode**, serves static assets from `dist/client` using `express.static("dist/client", { index: false })` so Express routes still handle `/`.
      5. Mounts `productRoutes` at `"/"`.
      6. Starts listening on port `3000`.
    - **Returns**: A `Promise` that resolves once setup finishes.

### `api/index.js`
- **Role / Layer**: Server (Vercel Serverless)
- **Purpose**: Provides a lightweight Express app entry point for Vercel serverless functions.
- **Imports & Exports**: Imports `express` and `productRoutes` from `../routes/productRoutes.js`. Exports `app` as default.
- **Functions / Sections Explained**:
  - Creates an Express `app`, mounts `productRoutes` at `"/"`, and exports `app` so Vercel can invoke it for incoming requests.

### `routes/productRoutes.js`
- **Role / Layer**: Route
- **Purpose**: Defines the URL endpoints for viewing products and connects them to `ProductController`.
- **Imports & Exports**: Imports `express` and `ProductController` from `../controllers/productController.js`. Exports `router` as default.
- **Functions / Sections Explained**:
  - `router.get("/", ProductController.showProduct)`: Maps the root URL `/` to `ProductController.showProduct` (defaults to product ID `1`).
  - `router.get("/product/:id", ProductController.showProduct)`: Maps `/product/1`, `/product/2`, etc. to `ProductController.showProduct` with `req.params.id`.

### `controllers/productController.js`
- **Role / Layer**: Controller
- **Purpose**: Coordinates data fetching from the Model, SSR HTML rendering from the View, and safe injection of initial state into `index.html`.
- **Imports & Exports**: Imports `fs`, `path`, `fileURLToPath` from `"url"`, and `ProductModel` from `../models/productModel.js`. Exports `ProductController`.
- **Functions / Sections Explained**:
  - `ProductController.showProduct(req, res)`:
    - **Inputs**: Express `req` (reads `req.params.id`, `req.originalUrl`, `req.app.get("vite")`) and `res`.
    - **Steps**:
      1. Reads `id = req.params.id || 1` and fetches `product = ProductModel.getById(id)`.
      2. Checks `isProd` (`process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL)`).
      3. In **dev mode**: reads `index.html`, runs `vite.transformIndexHtml(req.originalUrl, template)` to inject Vite's HMR client, and loads `/src/entry-server.jsx` via `vite.ssrLoadModule`.
      4. In **production mode**: caches and reads `dist/server/template.html` (`prodTemplate`) and imports `../dist/server/entry-server.js` (`prodRender`).
      5. Calls `render(product)` to get the rendered React HTML string (`appHtml`).
      6. Serializes `product ?? null` to JSON and escapes `<` as `\u003c` (`safeJson`) to prevent XSS attacks.
      7. Replaces `<!--ssr-title-->` with `product.name` (or `"Not Found"`), `<!--ssr-outlet-->` with `appHtml`, and `<!--initial-data-->` with `<script>window.__INITIAL_DATA__ = ${safeJson};</script>`.
      8. Sends HTTP `200` with `Content-Type: text/html`. On error, fixes the Vite stack trace (if in dev), logs the error, and sends HTTP `500`.
    - **Returns**: Nothing (writes directly to `res`).

### `models/productModel.js`
- **Role / Layer**: Model
- **Purpose**: Stores the in-memory list of tour packages and provides a lookup method by ID.
- **Imports & Exports**: No imports. Exports `ProductModel`.
- **Functions / Sections Explained**:
  - `ProductModel.getById(id)`:
    - **Inputs**: `id` (string from URL params or number).
    - **Steps**: Converts `id` with `Number(id)` and searches the `products` array using `.find()`.
    - **Returns**: The matching product object (`{ id, name, description, price }`), or `null` if no match exists.

### `index.html`
- **Role / Layer**: View (HTML Template)
- **Purpose**: Base HTML document used as the SSR template in dev mode and as the source for `dist/server/template.html` in production.
- **Imports & Exports**: Loads `/src/entry-client.jsx` via `<script type="module" src="/src/entry-client.jsx"></script>`.
- **Functions / Sections Explained**:
  - `<!--ssr-title-->`: Replaced by the server with the product name or `"Not Found"`.
  - `<div id="root"><!--ssr-outlet--></div>`: Replaced by the server with the rendered HTML from `entry-server.jsx`.
  - `<!--initial-data-->`: Kept outside any `<script>` tag so editors do not flag invalid JS syntax; replaced on the server with `<script>window.__INITIAL_DATA__ = ...;</script>`.

### `src/App.jsx`
- **Role / Layer**: View (React Component)
- **Purpose**: Renders the product card UI, an interactive "Interested" like counter, and navigation links between Package 1 and Package 2.
- **Imports & Exports**: Imports `React` and `useState` from `"react"`. Exports `App` as default.
- **Functions / Sections Explained**:
  - `App({ product })`:
    - **Inputs**: `{ product }` prop (a product object or `null`).
    - **Steps**:
      1. Initializes `const [likes, setLikes] = useState(0)`.
      2. If `!product`, returns `<h1>Package Not Found!</h1>`.
      3. Otherwise renders the product name, description, price, an `Interested ❤️ ({likes})` button that increments `likes` on click, and links to `/product/1` and `/product/2`.
    - **Returns**: React JSX element.

### `src/entry-server.jsx`
- **Role / Layer**: View (SSR Renderer)
- **Purpose**: Exposes the `render` function that converts `<App />` into an HTML string on the server.
- **Imports & Exports**: Imports `React`, `renderToString` from `"react-dom/server"`, and `App` from `"./App.jsx"`. Exports `render`.
- **Functions / Sections Explained**:
  - `render(product)`:
    - **Inputs**: `product` (product object or `null`).
    - **Steps**: Calls `renderToString(<App product={product} />)`.
    - **Returns**: An HTML string to be inserted into `<!--ssr-outlet-->`.

### `src/entry-client.jsx`
- **Role / Layer**: Client Hydration
- **Purpose**: Runs in the browser to attach React event handlers to the server-rendered HTML inside `#root`.
- **Imports & Exports**: Imports `React`, `hydrateRoot` from `"react-dom/client"`, and `App` from `"./App.jsx"`. Exports nothing.
- **Functions / Sections Explained**:
  - Reads `const product = window.__INITIAL_DATA__;` (injected by `ProductController`).
  - Calls `hydrateRoot(document.getElementById("root"), <App product={product} />);` so the existing DOM becomes interactive.

### `vite.config.js`
- **Role / Layer**: Config
- **Purpose**: Configures Vite to use `@vitejs/plugin-react` for JSX compilation.
- **Imports & Exports**: Imports `defineConfig` from `"vite"` and `react` from `"@vitejs/plugin-react"`. Exports the Vite config object as default.

### `package.json`
- **Role / Layer**: Config (Project Manifest)
- **Purpose**: Defines ES module mode (`"type": "module"`), dependencies (`express`, `react`, `react-dom`), devDependencies (`vite`, `@vitejs/plugin-react`), and scripts (`dev`, `build`, `start`).

### `vercel.json`
- **Role / Layer**: Config (Deployment)
- **Purpose**: Configures Vercel to run `npm run build`, serve static files from `dist/client`, bundle `dist/server/**` with `api/index.js`, and rewrite all incoming URLs (`/(.*)`) to `/api/index.js`.

### `.gitignore`
- **Role / Layer**: Config (Git)
- **Purpose**: Excludes `node_modules` and `dist` from version control.

---

## 4. End-to-End Request Flow (How SSR Works Here)

Here is what happens step-by-step when a user visits `/product/1` (the same flow runs for `/product/2`, or `/` which defaults to ID `1`):

1. **Browser request hits Express**: Locally, `server.js` receives `GET /product/1`. On Vercel, `vercel.json` rewrites `/product/1` to `api/index.js`.
2. **Route matching**: `routes/productRoutes.js` matches `/product/:id` (or `/`) and calls `ProductController.showProduct(req, res)`.
3. **Controller logic**: `ProductController.showProduct` reads `req.params.id || 1`.
4. **Data lookup**: `ProductModel.getById(id)` finds the matching object in the `products` array (or returns `null` if not found).
5. **HTML template loading**:
   - In **dev**, `ProductController` reads `index.html` and passes it through `vite.transformIndexHtml`.
   - In **production**, `ProductController` reads the pre-built `dist/server/template.html`.
6. **Server-side rendering**: `ProductController` loads `render` (from `src/entry-server.jsx` via `vite.ssrLoadModule` in dev, or `dist/server/entry-server.js` in prod) and calls `render(product)`. This runs `App` with `renderToString` and produces the HTML string.
7. **Placeholder replacement**: `ProductController` replaces:
   - `<!--ssr-title-->` with `product.name` (or `"Not Found"`)
   - `<!--ssr-outlet-->` with `appHtml`
   - `<!--initial-data-->` with `<script>window.__INITIAL_DATA__ = ${safeJson};</script>` (with `<` escaped as `\u003c`).
8. **Send HTML**: Express responds with `200 OK` (`Content-Type: text/html`) containing the full HTML page.
9. **Browser render & Hydration**:
   - The browser immediately renders the SSR HTML from `<div id="root">`.
   - The browser executes the injected `<script>` tag, setting `window.__INITIAL_DATA__`.
   - The browser loads `/src/entry-client.jsx`, reads `window.__INITIAL_DATA__`, and calls `hydrateRoot(...)`, making the `Interested ❤️ (0)` button interactive.

---

## 5. Dev Mode vs Production / Deployment

### Development (`npm run dev`)
- Runs `node server.js` with `NODE_ENV` unset (not `"production"`).
- `server.js` starts Vite with `middlewareMode: true` and `appType: "custom"`.
- `ProductController` uses `vite.transformIndexHtml` and `vite.ssrLoadModule("/src/entry-server.jsx")` on each request so edits to `src/App.jsx` or `index.html` reflect without a full production build.

### Production Build & Local Start (`npm run build` & `npm start`)
- `npm run build` runs three steps:
  1. `vite build --outDir dist/client`: Bundles client JS/assets and outputs `dist/client/index.html`.
  2. `vite build --ssr src/entry-server.jsx --outDir dist/server`: Compiles the SSR entry into `dist/server/entry-server.js`.
  3. Renames `dist/client/index.html` to `dist/server/template.html`.
     - **Why?** In `server.js`, `express.static("dist/client", { index: false })` serves static JS/CSS files, and moving `index.html` out of `dist/client` into `dist/server/template.html` ensures `/` is always handled by the SSR controller and keeps the HTML template alongside the SSR bundle.
- `npm start` sets `process.env.NODE_ENV = 'production'` and imports `server.js`.

### Vercel Deployment (`vercel.json` & `api/index.js`)
- `vercel.json` runs `npm run build`, serves static client assets from `dist/client`, includes `dist/server/**` in the `api/index.js` serverless function, and rewrites `/(.*)` to `/api/index.js`.
- In `controllers/productController.js`, `isProd` checks `process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL)` so Vercel automatically uses `dist/server/template.html` and `dist/server/entry-server.js`.

---

## 6. How to Run & Verify

### Install & Run Commands
```bash
# 1. Install dependencies
npm install

# 2. Start in development mode (http://localhost:3000)
npm run dev

# 3. Build and run in production mode
npm run build
npm start
```

### Verify SSR
1. Open `http://localhost:3000/product/1` (or `/product/2`) in your browser.
2. Press `Ctrl + U` (View Page Source).
3. Confirm that `<div id="root">` already contains the rendered `<h1>`, `<p>`, `<h3>`, and `<button>` HTML, and that `<script>window.__INITIAL_DATA__ = ...;</script>` is present (not raw JSON text).

### Verify Hydration
1. Click the **Interested ❤️ (0)** button on the page.
2. Confirm the counter increments to `Interested ❤️ (1)`, `Interested ❤️ (2)`, etc.

---

## 7. Common Gotchas & Fixes

- **Putting `<!--initial-data-->` inside `<script>` in `index.html`**:
  - HTML comments (`<!-- ... -->`) inside a `<script>` tag are flagged by code editors as invalid JavaScript syntax. Keeping `<!--initial-data-->` outside `<script>` in `index.html` and having the server inject the full `<script>window.__INITIAL_DATA__ = ...;</script>` tag avoids this error.
- **Injecting raw `JSON.stringify(product)` without `<script>`**:
  - If `<!--initial-data-->` is replaced with raw JSON instead of `<script>window.__INITIAL_DATA__ = ...;</script>`, the browser prints the raw JSON text visibly on the page, `window.__INITIAL_DATA__` remains `undefined`, and React hydration renders `Package Not Found!`.
- **Editing backend files without restarting the server**:
  - Vite HMR only reloads frontend/SSR modules (`src/*`). Changes to `server.js`, `routes/productRoutes.js`, `controllers/productController.js`, or `models/productModel.js` require stopping the server (`Ctrl + C`) and restarting it (`npm run dev`).
