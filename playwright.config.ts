import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir:"./tests/e2e",
  timeout:55000,
  workers:1,
  use:{
    baseURL:process.env.BUNK_TEST_URL ?? "http://localhost:5173",
    channel:process.env.BUNK_BROWSER_CHANNEL ?? "chrome",
    viewport:{width:1440,height:900},
    launchOptions:{args:["--enable-webgl","--enable-unsafe-swiftshader"]},
    screenshot:"only-on-failure",
    trace:"retain-on-failure"
  }
});
