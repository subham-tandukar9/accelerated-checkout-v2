import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  allowedActionOrigins: ["*.myshopify.com"],
} satisfies Config;
