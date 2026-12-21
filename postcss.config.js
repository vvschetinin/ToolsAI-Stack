import purgecss from "@fullhuman/postcss-purgecss";
import autoprefixer from "autoprefixer";
import cssnano from "cssnano";

const purgeCSSPlugin = purgecss.default || purgecss;

export default (ctx) => ({
  plugins: [
    autoprefixer(),
    // ИСПРАВЛЕНИЕ: убираем { preset: 'default' }, оставляем пустой вызов или пустой объект
    ctx.env === "production" ? cssnano({}) : false,

    ctx.env === "production"
      ? purgeCSSPlugin({
          content: ["./**/*.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
          safelist: {
            standard: [/-(leave|enter|appear)(|-(to|from|active))$/],
            deep: [/-(leave|enter|appear)(|-(to|from|active))$/],
          },
          defaultExtractor: (content) => content.match(/[\w-/:%]+(?<!:)/g) || [],
        })
      : false,
  ],
});
