export default function DesignSettings({
  Section,
  Choice,
  COLOR_FIELDS,
  theme,
  changeColor,
  changeShape,
  changeComponent,
  showHighlight,
}) {
  return (
    <>
      <Section
        title="رنگ‌ها"
        description="هر رنگ کاربرد مشخصی دارد. تغییرات را هم‌زمان در پیش‌نمایش ببینید."
      >
        <div className="space-y-4">
          {COLOR_FIELDS.map(([key, title, description]) => (
            <div key={key}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">{title}</div>
                  <div className="text-[10px] leading-5 text-[var(--theme-muted)]">
                    {description}
                  </div>
                </div>

                <input
                  type="color"
                  value={theme.colors[key]}
                  onFocus={() => showHighlight(key)}
                  onChange={(e) => changeColor(key, e.target.value)}
                  className="h-10 w-10 cursor-pointer rounded-lg border p-0"
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="گردی گوشه‌ها"
        description="هرچه بیشتر باشد، ظاهر نرم‌تر و دوستانه‌تر می‌شود."
      >
        <div className="grid grid-cols-2 gap-2">
          {[
            ["8px", "تیز", "تیز و رسمی"],
            ["14px", "مدرن", "متعادل"],
            ["20px", "نرم", "نرم و دوستانه"],
            ["28px", "گرد", "گرد و دوستانه"],
          ].map(([value, title, desc]) => (
            <Choice
              key={value}
              title={title}
              description={desc}
              active={theme.shape.radius === value}
              onClick={() => changeShape("radius", value)}
            >
              <div
                className="mt-3 h-8 border-2 border-[var(--theme-primary)]"
                style={{ borderRadius: value }}
              />
            </Choice>
          ))}
        </div>
      </Section>

      <Section
        title="کارت محصول"
        description="نوع نمایش کارت و سایه محصولات را مشخص می‌کند."
      >
        <div className="space-y-2">
          <Choice
            title="نرم"
            description="سایه نرم و ظاهر فروشگاهی"
            active={theme.components.cardStyle === "soft"}
            onClick={() => changeComponent("cardStyle", "soft")}
          />
          <Choice
            title="تخت"
            description="بدون سایه، ساده و مینیمال"
            active={theme.components.cardStyle === "flat"}
            onClick={() => changeComponent("cardStyle", "flat")}
          />
          <Choice
            title="حاشیه‌دار"
            description="حاشیه مشخص و ظاهر رسمی"
            active={theme.components.cardStyle === "bordered"}
            onClick={() => changeComponent("cardStyle", "bordered")}
          />
        </div>
      </Section>

      <Section
        title="دکمه‌ها"
        description="ظاهر دکمه‌های اصلی مانند افزودن به سبد و پرداخت."
      >
        <div className="space-y-2">
          <Choice
            title="پررنگ"
            description="پررنگ و واضح"
            active={theme.components.buttonStyle === "solid"}
            onClick={() => {
              changeComponent("buttonStyle", "solid");
              showHighlight("buttonStyle");
            }}
          />
          <Choice
            title="حاشیه‌ای"
            description="سبک‌تر و مینیمال"
            active={theme.components.buttonStyle === "outline"}
            onClick={() => {
              changeComponent("buttonStyle", "outline");
              showHighlight("buttonStyle");
            }}
          />
        </div>
      </Section>

      <Section
        title="گوشه‌های دکمه"
        description="گردی دکمه‌ها را مستقل از کارت‌ها تنظیم کنید."
      >
        <div className="grid grid-cols-2 gap-2">
          {[
            ["8px", "تیز"],
            ["14px", "متعادل"],
            ["20px", "نرم"],
            ["28px", "گرد"],
          ].map(([value, title]) => (
            <Choice
              key={value}
              title={title}
              description={value}
              active={(theme.components.buttonRadius || theme.shape.radius) === value}
              onClick={() => {
                changeComponent("buttonRadius", value);
                showHighlight("buttonRadius");
              }}
            >
              <div
                className="mt-3 h-8 border-2 border-[var(--theme-primary)]"
                style={{ borderRadius: value }}
              />
            </Choice>
          ))}
        </div>
      </Section>

      <Section
        title="اندازه دکمه‌ها"
        description="ارتفاع و فضای داخلی دکمه‌های فروشگاه را یکدست کنید."
      >
        <div className="space-y-2">
          {[
            ["compact", "جمع‌وجور", "کوتاه‌تر و کم‌فاصله‌تر"],
            ["normal", "معمولی", "اندازه متعادل"],
            ["large", "بزرگ", "بلندتر و خواناتر"],
          ].map(([value, title, description]) => (
            <Choice
              key={value}
              title={title}
              description={description}
              active={(theme.components.buttonSize || "normal") === value}
              onClick={() => {
                changeComponent("buttonSize", value);
                showHighlight("buttonSize");
              }}
            />
          ))}
        </div>
      </Section>
    </>
  );
}