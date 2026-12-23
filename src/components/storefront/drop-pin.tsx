import type { ProductView } from "@/domains/catalog/view";
import { ImpressionList } from "@/components/product/impressions";
import { RankedRow } from "@/components/product/ranked-row";

/** ?drop=[slug] — pins the exact item from a clip above the directory with 1-tap Beli. */
export function DropPin({ product, src, title = "Dari klip yang barusan kamu tonton" }: { product: ProductView; src: string; title?: string }) {
  return (
    <section aria-labelledby="drop-title" className="mb-[30px]">
      <h2 id="drop-title" className="mb-3.5 text-[20px] font-bold tracking-[-0.02em]">
        {title}
      </h2>
      <ImpressionList className="flex flex-col gap-2.5" src={src}>
        <RankedRow product={product} rank={product.rank} attr={{ ref: "drop", src, cat: product.category }} highlight />
      </ImpressionList>
    </section>
  );
}
