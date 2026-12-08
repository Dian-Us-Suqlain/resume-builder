import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { render } from "@/test/pdf";
import { countPages } from "@/lib/pdf/render";
import { SAMPLES } from "@/fixtures/samples";
import { TEMPLATES } from "@/lib/resume/schema";
it.skipIf(!process.env.DUMP_DIR)("dump", async () => {
  for (const t of TEMPLATES)
    for (const [n, s] of Object.entries(SAMPLES)) {
      for (const d of [0, 5]) {
        const r = {
          ...s,
          basics: { ...s.basics },
          meta: { ...s.meta, settings: { ...s.meta.settings, template: t } },
        };
        const b = await render(r, d);
        writeFileSync(`${process.env.DUMP_DIR}/${t}-${n}-d${d}.pdf`, b);
        console.log(t, n, "density", d, "pages", countPages(b));
      }
    }
});
