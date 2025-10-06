import React from "react";

const steps = [
  {
    title: "انتخاب خدمت",
    desc: "دسته‌بندی را ببین و ارائه‌دهنده مناسب را پیدا کن.",
  },
  { title: "رزرو زمان", desc: "زمان خالی را انتخاب کن و رزرو را ثبت کن." },
  {
    title: "پرداخت امن",
    desc: "از کیف پول استفاده کن؛ کنسل شد؟ بازگشت وجه داریم.",
  },
];

export default function HowItWorks() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-10">
      <h2 className="text-xl font-bold mb-4">چطور کار می‌کند؟</h2>
      <div className="grid md:grid-cols-3 gap-4">
        {steps.map((s, i) => (
          <div key={i} className="p-6 rounded-2xl bg-white border shadow-sm">
            <div className="text-3xl font-extrabold text-gray-300">{i + 1}</div>
            <div className="mt-2 font-semibold">{s.title}</div>
            <div className="text-gray-600 text-sm mt-1">{s.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
