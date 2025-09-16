import React, { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";

interface SlideTabsProps {
  tabs: string[];
  selectedTab: number;
  onTabChange: (index: number) => void;
  className?: string;
}

export const SlideTabs = ({ tabs, selectedTab, onTabChange, className = "" }: SlideTabsProps) => {
  const [position, setPosition] = useState({
    left: 0,
    width: 0,
    opacity: 0,
  });
  const tabsRef = useRef<(HTMLLIElement | null)[]>([]);

  // This effect runs when the component mounts or when the selected tab changes.
  // It calculates the position of the selected tab and sets the cursor.
  useEffect(() => {
    const selectedTabElement = tabsRef.current[selectedTab];
    if (selectedTabElement) {
      const { width } = selectedTabElement.getBoundingClientRect();
      setPosition({
        left: selectedTabElement.offsetLeft,
        width,
        opacity: 1,
      });
    }
  }, [selectedTab]);

  return (
    <ul
      onMouseLeave={() => {
        // When the mouse leaves the container, reset the cursor
        // to the position of the currently selected tab.
        const selectedTabElement = tabsRef.current[selectedTab];
        if (selectedTabElement) {
          const { width } = selectedTabElement.getBoundingClientRect();
          setPosition({
            left: selectedTabElement.offsetLeft,
            width,
            opacity: 1,
          });
        }
      }}
      className={`relative mx-auto flex w-fit rounded-full border-2 border-black bg-white p-0.5 dark:border-white dark:bg-neutral-800 ${className}`}
    >
      {tabs.map((tab, i) => (
        <Tab
          key={tab}
          ref={(el) => {
            tabsRef.current[i] = el;
          }}
          setPosition={setPosition}
          onClick={() => onTabChange(i)}
          isSelected={selectedTab === i}
        >
          {tab}
        </Tab>
      ))}

      <Cursor position={position} />
    </ul>
  );
};

// The Tab component is wrapped in forwardRef to accept a ref from its parent.
const Tab = React.forwardRef<
  HTMLLIElement,
  {
    children: React.ReactNode;
    setPosition: (position: { left: number; width: number; opacity: number }) => void;
    onClick: () => void;
    isSelected: boolean;
  }
>(({ children, setPosition, onClick, isSelected }, ref) => {
  return (
    <li
      ref={ref}
      onClick={onClick}
      onMouseEnter={() => {
        if (!ref || typeof ref === 'function' || !ref.current) return;

        const { width } = ref.current.getBoundingClientRect();

        setPosition({
          left: ref.current.offsetLeft,
          width,
          opacity: 1,
        });
      }}
      className={`relative z-10 block cursor-pointer px-2 py-1 text-xs font-bold uppercase text-white mix-blend-difference md:px-5 md:py-3 md:text-base transition-colors ${
        isSelected ? 'text-black dark:text-white' : 'text-gray-600 dark:text-gray-400'
      }`}
    >
      {children}
    </li>
  );
});

Tab.displayName = "Tab";

interface CursorProps {
  position: {
    left: number;
    width: number;
    opacity: number;
  };
}

const Cursor = ({ position }: CursorProps) => {
  return (
    <motion.li
      animate={{
        ...position,
      }}
      className="absolute z-0 h-7 rounded-full bg-black dark:bg-white md:h-12"
    />
  );
};
