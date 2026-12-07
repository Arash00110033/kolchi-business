export default function StoreSettings({
  Section,
  Choice,
  storeName,
  setStoreName,
  slogan,
  setSlogan,
  theme,
  changeWidth,
  changeTypography,
}) {
  return (
    <>
      <Section
        title="اطلاعات فروشگاه"
        description="نام و شعار فروشگاه در بخش‌های مختلف فروشگاه و پیش‌نمایش نمایش داده می‌شوند."
      >
        <label className="block text-sm font-bold">
          نام فروشگاه
        </label>

        <input
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
          placeholder="مثلاً فروشگاه کولچی"
          className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2 outline-none"
          maxLength={80}
        />

        <label className="mt-4 block text-sm font-bold">
          شعار فروشگاه
        </label>

        <input
          value={slogan}
          onChange={(e) => setSlogan(e.target.value)}
          placeholder="مثلاً انتخابی برای هر سلیقه"
          className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2 outline-none"
          maxLength={120}
        />
      </Section>

      <Section
        title="عرض محتوا"
        description="عرض محتوای فروشگاه روی نمایشگرهای بزرگ را مشخص می‌کند."
      >
        <div className="space-y-2">
          {[
            ["1180px", "جمع‌وجور", "مناسب برای نمایش فشرده"],
            ["1340px", "متعادل", "مناسب برای بیشتر فروشگاه‌ها"],
            ["1540px", "پهن", "مناسب برای چیدمان باز و مدرن"],
          ].map(([value, title, desc]) => (
            <Choice
              key={value}
              title={title}
              description={desc}
              active={theme.layout.maxWidth === value}
              onClick={() => changeWidth(value)}
            />
          ))}
        </div>
      </Section>

      <Section
        title="فونت"
        description="فونت تمام بخش‌های پیش‌نمایش را کنترل می‌کند."
      >
        <select
          value={theme.typography.fontFamily}
          onChange={(e) => changeTypography(e.target.value)}
          className="w-full rounded-xl border bg-transparent px-3 py-3"
        >
          <option value="Arial, Helvetica, sans-serif">Arial</option>
          <option value="Tahoma, Arial, sans-serif">Tahoma</option>
          <option value="Verdana, Arial, sans-serif">Verdana</option>
          <option value="Georgia, serif">Georgia</option>
        </select>
      </Section>
    </>
  );
}