
"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  Check,
  PackagePlus,
  Plus,
  RefreshCw,
  Tag,
} from "lucide-react";

import {
  isSupabaseConfigured,
  supabase,
} from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
};

type Product = {
  id: string;
  name: string;
  default_weight_grams: number;
  category_id: string | null;
};

type Price = {
  product_id: string;
  price_paise: number;
  in_stock: boolean;
  cutoff_time: string | null;
  price_date: string;
};

export default function PricesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [prices, setPrices] = useState<Price[]>([]);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  const [saving, setSaving] = useState<string | null>(null);

  const [today, setToday] = useState({
    label: "Today",
    iso: "",
  });

  // Local date in YYYY-MM-DD format
  function getLocalDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  // Show success message
  function showSuccess(text: string) {
    setMessageType("success");
    setMessage(text);
  }

  // Show error message
  function showError(text: string) {
    setMessageType("error");
    setMessage(text);
  }

  // Load categories, products and daily prices
  const load = useCallback(async () => {
    if (!supabase) return;

    const [cats, items, values] = await Promise.all([
      supabase
        .from("categories")
        .select("id,name")
        .order("sort_order"),

      supabase
        .from("products")
        .select("id,name,default_weight_grams,category_id")
        .order("name"),

      supabase
        .from("daily_prices")
        .select(
          "product_id,price_paise,in_stock,cutoff_time,price_date"
        )
        .order("price_date", { ascending: false })
        .limit(100),
    ]);

    if (cats.error) {
      throw new Error("Categories: " + cats.error.message);
    }

    if (items.error) {
      throw new Error("Products: " + items.error.message);
    }

    if (values.error) {
      throw new Error("Prices: " + values.error.message);
    }

    setCategories(cats.data || []);
    setProducts(items.data || []);
    setPrices(values.data || []);
  }, []);

  // Initialize page
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const now = new Date();

      setToday({
        label: now.toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
        }),
        iso: getLocalDate(),
      });

      void load().catch((error) => {
        showError(
          error instanceof Error
            ? error.message
            : "Could not load shop data."
        );
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);

  // Common API request function
  async function request(
    path: string,
    method: "POST" | "PUT",
    body: object
  ) {
    if (!supabase) {
      throw new Error("Supabase is not configured.");
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error("Please sign in as the owner first.");
    }

    const response = await fetch(path, {
      method,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body),
    });

    const responseText = await response.text();

    let data: {
      error?: string;
      message?: string;
    } = {};

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Invalid server response (${response.status}).`
        );
      }
    }

    if (!response.ok) {
      throw new Error(
        data.error || `Request failed (${response.status}).`
      );
    }

    return data;
  }

  // Create category or product
  async function create(
    event: FormEvent<HTMLFormElement>,
    type: "category" | "product"
  ) {
    event.preventDefault();

    // Capture the form BEFORE awaiting the API
    const formElement = event.currentTarget;
    const form = new FormData(formElement);

    try {
      setMessage("");

      await request("/api/admin/catalog", "POST", {
        type,
        name: form.get("name"),
        description: form.get("description"),
        categoryId: form.get("categoryId"),
        defaultWeight: form.get("defaultWeight"),
      });

      // Reset the captured form safely
      formElement.reset();

      await load();

      showSuccess(
        type === "category"
          ? "Category added successfully."
          : "Product added successfully."
      );
    } catch (error) {
      showError(
        error instanceof Error
          ? error.message
          : "Could not create item."
      );
    }
  }

  // Save today's price
  async function savePrice(
    event: FormEvent<HTMLFormElement>,
    productId: string
  ) {
    event.preventDefault();

    // Capture form data before asynchronous operations
    const form = new FormData(event.currentTarget);

    try {
      setSaving(productId);
      setMessage("");

      await request("/api/admin/catalog", "PUT", {
        productId,
        price: form.get("price"),
        inStock: form.get("inStock") === "on",
        cutoffTime: form.get("cutoffTime"),
      });

      await load();

      showSuccess("Today's price saved successfully.");
    } catch (error) {
      showError(
        error instanceof Error
          ? error.message
          : "Could not save price."
      );
    } finally {
      setSaving(null);
    }
  }

  // Find today's price for each product
  const priceFor = (id: string) =>
    prices.find(
      (p) =>
        p.product_id === id &&
        p.price_date === today.iso
    );

  // Supabase configuration check
  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-16">
        <h1 className="text-4xl font-extrabold">
          Today's Prices
        </h1>

        <p className="mt-4 rounded-2xl bg-amber-50 p-5 text-amber-900">
          Add your Supabase details to .env.local, then refresh
          this page to manage prices.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">

      {/* Dashboard Header */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="eyebrow">
            <Tag size={15} />
            Owner dashboard
          </p>

          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
            Today's Prices
          </h1>

          <p className="mt-2 text-[var(--muted)]">
            {today.label} · Changes update the customer menu instantly.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              void load().then(
                () => showSuccess("Shop data refreshed."),
                (error) =>
                  showError(
                    error instanceof Error
                      ? error.message
                      : "Refresh failed."
                  )
              );
            }}
            className="button-secondary"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <Link
            href="/admin/workers"
            className="button-secondary"
          >
            Workers
          </Link>
        </div>
      </div>

      {/* Success and Error Messages */}
      {message && (
        <p
          className={`mt-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
            messageType === "success"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-red-50 text-red-800"
          }`}
          role="status"
        >
          <Check size={17} />
          {message}
        </p>
      )}

      {/* Category and Product Forms */}
      <section className="mt-8 grid gap-5 lg:grid-cols-[1fr_1fr]">

        {/* New Category */}
        <form
          onSubmit={(e) => create(e, "category")}
          className="card p-5"
        >
          <h2 className="font-extrabold">
            New category
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
            <input
              className="input"
              name="name"
              required
              placeholder="e.g. Fresh cuts"
            />

            <button
              type="submit"
              className="button-secondary"
            >
              <Plus size={17} />
              Add
            </button>
          </div>
        </form>

        {/* New Product */}
        <form
          onSubmit={(e) => create(e, "product")}
          className="card p-5"
        >
          <h2 className="font-extrabold">
            New product
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              className="input"
              name="name"
              required
              placeholder="e.g. Skinless Curry Cut"
            />

            <select
              className="input"
              name="categoryId"
            >
              <option value="">
                No category yet
              </option>

              {categories.map((category) => (
                <option
                  value={category.id}
                  key={category.id}
                >
                  {category.name}
                </option>
              ))}
            </select>

            <input
              className="input"
              name="defaultWeight"
              type="number"
              min="1"
              defaultValue="500"
              placeholder="Weight in grams"
            />

            <button
              type="submit"
              className="button-primary"
            >
              <PackagePlus size={17} />
              Add product
            </button>
          </div>
        </form>
      </section>

      {/* Today's Menu */}
      <section className="mt-8">
        <h2 className="text-xl font-extrabold">
          Set today's menu
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {products.map((product) => {
            const price = priceFor(product.id);

            return (
              <form
                key={product.id}
                onSubmit={(e) => savePrice(e, product.id)}
                className="card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold">
                      {product.name}
                    </h3>

                    <p className="text-sm text-[var(--muted)]">
                      Default pack: {product.default_weight_grams}g
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
                    <input
                      name="inStock"
                      type="checkbox"
                      defaultChecked={price?.in_stock ?? true}
                    />
                    In stock
                  </label>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <label>
                    <span className="label">
                      Price (₹)
                    </span>

                    <input
                      className="input"
                      name="price"
                      required
                      type="number"
                      min="0"
                      step="1"
                      defaultValue={
                        price
                          ? price.price_paise / 100
                          : ""
                      }
                      placeholder="0"
                    />
                  </label>

                  <label>
                    <span className="label">
                      Order cut-off
                    </span>

                    <input
                      className="input"
                      name="cutoffTime"
                      type="time"
                      defaultValue={
                        price?.cutoff_time?.slice(0, 5) || ""
                      }
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="button-primary mt-4 w-full"
                  disabled={saving === product.id}
                >
                  {saving === product.id
                    ? "Saving..."
                    : "Save today's price"}
                </button>
              </form>
            );
          })}
        </div>

        {products.length === 0 && (
          <div className="card mt-4 p-8 text-center text-[var(--muted)]">
            Add a category and product above to start setting prices.
          </div>
        )}
      </section>

      {/* Recent Price History */}
      <section className="mt-10">
        <h2 className="text-xl font-extrabold">
          Recent price history
        </h2>

        <div className="card mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-[var(--line)] bg-stone-50 text-[var(--muted)]">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Availability</th>
              </tr>
            </thead>

            <tbody>
              {prices.slice(0, 20).map((p, i) => (
                <tr
                  className="border-b border-[var(--line)] last:border-0"
                  key={`${p.product_id}-${p.price_date}-${i}`}
                >
                  <td className="px-5 py-3">
                    {p.price_date}
                  </td>

                  <td className="px-5 py-3 font-semibold">
                    {products.find(
                      (item) => item.id === p.product_id
                    )?.name || "Product"}
                  </td>

                  <td className="px-5 py-3">
                    ₹{p.price_paise / 100}
                  </td>

                  <td className="px-5 py-3">
                    {p.in_stock
                      ? "In stock"
                      : "Out of stock"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </main>
  );
}
