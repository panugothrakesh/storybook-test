import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: [
    "@storybook/addon-links",
    "@storybook/addon-essentials",
    "@chromatic-com/storybook",
    "@storybook/addon-interactions",
    "./sync-addon",
    "./adhoc-addon",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  core: {
    allowedHosts: true,
  },
  docs: {
    autodocs: "tag",
  },
  async viteFinal(config) {
    config.server = {
      ...(config.server ?? {}),
      host: true,
      // Allow the hosted preview domain + any subdomain of dealpulley.com.
      // Add more entries here if you expose the dev server on another hostname.
      allowedHosts: true,
    };
    return config;
  },
};
export default config;
