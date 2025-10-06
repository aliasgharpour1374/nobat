import React from "react";

export default function Footer() {
  return (
    <footer className="border-t mt-16">
      <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-gray-600 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div>© {new Date().getFullYear()} نوبتینو — همه حقوق محفوظ است.</div>
        <div className="flex gap-4">
          <a href="#" className="hover:text-gray-900">
            درباره ما
          </a>
          <a href="#" className="hover:text-gray-900">
            قوانین
          </a>
          <a href="#" className="hover:text-gray-900">
            تماس
          </a>
        </div>
      </div>
    </footer>
  );
}
