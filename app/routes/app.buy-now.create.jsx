import { redirect } from "react-router";
import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
  const referer = request.headers.get("referer") || "/";
  const redirectBack = (message) => {
    const url = new URL(referer);
    url.searchParams.set("buy_now_error", message);
    return redirect(url.toString());
  };

  const { storefront } = await authenticate.public.appProxy(request);

  if (!storefront) {
    return redirectBack("App is not installed on this store");
  }

  const formData = await request.formData();

  const variantId = parseInt(formData.get("id"));
  const quantity = parseInt(formData.get("quantity")) || 1;
  const sellingPlanRaw = formData.get("selling_plan");
  const sellingPlanId = sellingPlanRaw ? parseInt(sellingPlanRaw) : null;

  if (!variantId || !Number.isInteger(variantId)) {
    return redirectBack("Invalid variant");
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    return redirectBack("Invalid quantity");
  }

  const merchandiseId = `gid://shopify/ProductVariant/${variantId}`;

  const lineInput = {
    merchandiseId,
    quantity,
    ...(sellingPlanId && !isNaN(sellingPlanId)
      ? { sellingPlanId: `gid://shopify/SellingPlan/${sellingPlanId}` }
      : {}),
  };

  const query = `
    mutation CartCreate($lines: [CartLineInput!]!) {
      cartCreate(input: { lines: $lines }) {
        cart {
          id
          checkoutUrl
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  try {
    const response = await storefront.graphql(query, {
      variables: { lines: [lineInput] },
    });
    const data = await response.json();

    const userErrors = data?.data?.cartCreate?.userErrors;
    if (userErrors?.length) {
      return redirectBack(userErrors[0]?.message);
    }

    const checkoutUrl = data?.data?.cartCreate?.cart?.checkoutUrl;
    if (checkoutUrl) {
      return redirect(checkoutUrl);
    }

    return redirectBack("Unable to create checkout.");
  } catch (err) {
    console.error("Buy Now cartCreate error:", err);
    return redirectBack("Something went wrong. Please try again.");
  }
};
