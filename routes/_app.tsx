import { define } from "@/utils.ts";

export default define.page(function App({ Component }) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Open Scavenger</title>
      </head>
      <body class="bg-stone-50 text-stone-900 min-h-screen">
        <Component />
      </body>
    </html>
  );
});
