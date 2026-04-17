import type { Preview } from "@storybook/react";
import "../src/tailwind-entry.css";
import { withAdhocBanner } from "./decorators/AdhocBanner";

const preview: Preview = {
  decorators: [withAdhocBanner],
  parameters: {
    backgrounds: {
      default: "blue",
      values: [
        {
          name: "light",
          value: "#FFFFFF",
        },
        {
          name: "blue",
          value: "#B2DAFF",
        },
        {
          name: "dark",
          value: "#000000",
        },
      ],
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    viewport: {
      viewports: {
        xs: {
          name: "xs",
          styles: {
            width: "360px",
            height: "100%",
          },
        },
        sm: {
          name: "sm",
          styles: {
            width: "600px",
            height: "100%",
          },
        },
        md: {
          name: "md",
          styles: {
            width: "900px",
            height: "100%",
          },
        },
        lg: {
          name: "lg",
          styles: {
            width: "1200px",
            height: "100%",
          },
        },
        xl: {
          name: "xl",
          styles: {
            width: "1440px",
            height: "100%",
          },
        },
      },
    },
  },
};

export default preview;
