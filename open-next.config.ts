import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page in this app is personal and live, so no shared page cache is configured.
export default defineCloudflareConfig({});
