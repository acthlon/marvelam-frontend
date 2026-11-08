import { ItemCard } from "../common/ItemCard";

export default function SimilarCatalogItems({data}){
return (
  <>
    <div className="flex items-center justify-center gap-4">
      <span className="h-px flex-1 bg-white/10" />
      <h2 className="whitespace-nowrap font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400]">
        You May Also Like
      </h2>
      <span className="h-px flex-1 bg-white/10" />
    </div>

    <div className="relative mt-6">
      <div className="flex gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-6">
        {(data?.other_similar_items || []).map((item) => (
          <article
            key={item.id}
            className="group flex w-40 shrink-0 cursor-pointer flex-col sm:w-auto"
          >
            <ItemCard item={item} />
          </article>
        ))}
      </div>
    </div>
  </>
);
}