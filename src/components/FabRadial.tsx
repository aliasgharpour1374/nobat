"use client";

import React from "react";
import { useState } from "react";
import {
  FiPlus,
  FiEdit,
  FiTrash2,
  FiMessageSquare,
  FiSettings,
} from "react-icons/fi";

export default function FabRadial() {
  const [open, setOpen] = useState(false);

  const toggleMenu = () => setOpen(!open);

  const menuItems = [
    {
      icon: <FiEdit size={20} />,
      color: "bg-blue-600",
      hover: "hover:bg-blue-700",
      angle: -90,
    },
    {
      icon: <FiTrash2 size={20} />,
      color: "bg-red-600",
      hover: "hover:bg-red-700",
      angle: -135,
    },
    {
      icon: <FiMessageSquare size={20} />,
      color: "bg-green-600",
      hover: "hover:bg-green-700",
      angle: -45,
    },
    {
      icon: <FiSettings size={20} />,
      color: "bg-yellow-500",
      hover: "hover:bg-yellow-600",
      angle: 180,
    },
  ];

  return (
    <div className="fixed bottom-5 right-12 z-50">
      {/* دکمه‌های منو */}
      <div className="relative w-16 h-16">
        {menuItems.map((item, index) => {
          const x = open ? 80 * Math.cos((item.angle * Math.PI) / 180) : 0;
          const y = open ? 80 * Math.sin((item.angle * Math.PI) / 180) : 0;

          return (
            <button
              key={index}
              className={`absolute w-12 h-12 rounded-full text-white flex items-center justify-center shadow-lg transform transition-all duration-300 ${item.color} ${item.hover}`}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                opacity: open ? 1 : 0,
                transitionDelay: `${index * 70}ms`,
              }}
            >
              {item.icon}
            </button>
          );
        })}
      </div>

      {/* دکمه اصلی */}
      <button
        onClick={toggleMenu}
        className="w-16 h-16 rounded-full bg-purple-600 text-white shadow-lg flex items-center justify-center transition-transform duration-300 hover:bg-purple-700 relative z-10"
      >
        <FiPlus
          size={28}
          className={`${
            open ? "rotate-45" : ""
          } transition-transform duration-300`}
        />
      </button>
    </div>
  );
}
