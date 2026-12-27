import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _InputComponent as Input,
  _UploaderComponent as Uploader,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import AccountSecurity from "./AccountSecurity.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

const user = {
  local_user_view: {
    local_user: { totp_2fa_enabled: false },
    person: {},
  },
} as never;

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("account security", () => {
  it("sends the current password when updating two-factor authentication", async () => {
    const generate = vi
      .spyOn(lemmyApi, "generateTotpSecret")
      .mockResolvedValue(
        success({ totp_secret_url: "otpauth://totp/example" }),
      );
    const editTotp = vi
      .spyOn(lemmyApi, "editTotp")
      .mockResolvedValue(success({ enabled: true }));
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/", component: { template: "<div />" } }],
    });
    await router.push("/");
    await router.isReady();
    const app = createApp(AccountSecurity, { user });
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-checkbox", Checkbox);
    app.component("var-uploader", Uploader);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    const setupButton = Array.from(
      host.querySelectorAll<HTMLButtonElement>("button"),
    ).find(button => button.textContent?.includes("Enable 2-factor"));
    setupButton?.click();
    await vi.waitFor(() => expect(generate).toHaveBeenCalledTimes(1));
    await vi.waitFor(() =>
      expect(
        host.querySelector<HTMLInputElement>(
          'input[aria-label="Authenticator code"]',
        ),
      ).not.toBeNull(),
    );
    const form = host.querySelector("form");
    const passwordInput = host.querySelector<HTMLInputElement>(
      'input[aria-label="Old password"]:not([tabindex="-1"])',
    );
    const codeInput = host.querySelector<HTMLInputElement>(
      'input[aria-label="Authenticator code"]',
    );
    if (form && passwordInput && codeInput) {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(passwordInput, "current-password");
      passwordInput.dispatchEvent(new Event("input", { bubbles: true }));
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(codeInput, "123456");
      codeInput.dispatchEvent(new Event("input", { bubbles: true }));
      await nextTick();
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
    }
    await vi.waitFor(() =>
      expect(editTotp).toHaveBeenCalledWith({
        old_password: "current-password",
        totp_token: "123456",
        enabled: true,
      }),
    );
    app.unmount();
    router.options.history.destroy();
  });
});
