"use client";
import { useEffect, useRef, useState } from "react";
import { bodyStyleLabels, segmentLabels } from "@/lib/vehicleFilters";
import { useLanguage } from "./LanguageProvider";
import { useFilters } from "./FilterProvider";
import { getMessage, getSegmentTranslation, getBodyStyleTranslation } from "@/lib/i18n";

function FilterSlider({ id, label, value, min, max, step = 1, formatValue, onChange }) {
  return (
    <div className="filter-field rounded-xl bg-white p-3">
      <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
        <label htmlFor={id}>{label}</label>
        <span className="text-slate-800">{formatValue(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-lime-500"
      />
    </div>
  );
}

function SearchableFilter({
  id,
  label,
  allLabel,
  searchPlaceholder,
  emptyMessage,
  searchEmptyMessage,
  options,
  searchOptions = [],
  value,
  onChange,
  language,
  isOpen,
  setOpenFilter,
}) {
  const [search, setSearch] = useState("");
  const filterRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const normalizedSearch = search.trim().toLocaleLowerCase(language);
  const optionsToFilter = normalizedSearch && searchOptions.length > 0 ? searchOptions : options;
  const filteredOptions = optionsToFilter.filter((option) =>
    option.label.toLocaleLowerCase(language).includes(normalizedSearch)
  );
  const selectedOption = [...options, ...searchOptions].find((option) => option.value === value);

  useEffect(() => {
    if (!isOpen) return undefined;

    searchRef.current?.focus();
    const closeOnOutsideClick = (event) => {
      if (!filterRef.current?.contains(event.target)) {
        setOpenFilter(null);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [isOpen, setOpenFilter]);

  const closeList = (restoreFocus = false) => {
    setOpenFilter(null);
    setSearch("");
    if (restoreFocus) triggerRef.current?.focus();
  };

  const selectOption = (optionValue) => {
    onChange(optionValue);
    closeList(true);
  };

  const focusOption = (currentOption, direction) => {
    const optionElements = listRef.current?.querySelectorAll('[role="option"]');
    if (!optionElements?.length) return;

    const currentIndex = Array.from(optionElements).indexOf(currentOption);
    const nextIndex = currentIndex < 0
      ? (direction > 0 ? 0 : optionElements.length - 1)
      : (currentIndex + direction + optionElements.length) % optionElements.length;
    optionElements[nextIndex].focus();
  };

  const handleOptionKeyDown = (event, optionValue) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectOption(optionValue);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusOption(event.currentTarget, event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Escape") {
      closeList(true);
    }
  };

  return (
    <div className="filter-field rounded-xl bg-white p-3">
      <label htmlFor={id} className="mb-2 block text-[11px] font-bold text-slate-600">{label}</label>
      <div className="relative" ref={filterRef}>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={`${id}-options`}
          onClick={() => {
            setSearch("");
            setOpenFilter(isOpen ? null : id);
          }}
          className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-semibold text-slate-800 outline-none transition focus:border-lime-500 focus:ring-2 focus:ring-lime-100"
        >
          <span>{selectedOption?.label || allLabel}</span>
          <span aria-hidden="true" className="text-slate-400">{isOpen ? "▲" : "▼"}</span>
        </button>
        {isOpen && (
          <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  closeList(true);
                } else if (event.key === "ArrowDown") {
                  event.preventDefault();
                  focusOption(null, 1);
                }
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              aria-controls={`${id}-options`}
              className="mb-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-lime-500 focus:ring-2 focus:ring-lime-100"
            />
            <div
              id={`${id}-options`}
              ref={listRef}
              role="listbox"
              aria-label={label}
              className="max-h-56 overflow-y-auto"
            >
              <div
                role="option"
                aria-selected={!value}
                tabIndex={0}
                onClick={() => selectOption("")}
                onKeyDown={(event) => handleOptionKeyDown(event, "")}
                className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none hover:bg-lime-50 focus:bg-lime-50 ${
                  !value ? "bg-lime-50 text-lime-800" : ""
                }`}
              >
                {allLabel}
              </div>
              {filteredOptions.map((option) => (
                <div
                  key={option.value}
                  role="option"
                  aria-selected={value === option.value}
                  tabIndex={0}
                  onClick={() => selectOption(option.value)}
                  onKeyDown={(event) => handleOptionKeyDown(event, option.value)}
                  className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none hover:bg-lime-50 focus:bg-lime-50 ${
                    value === option.value ? "bg-lime-50 text-lime-800" : ""
                  }`}
                >
                  {option.label}
                </div>
              ))}
              {filteredOptions.length === 0 && (
                <p className="px-3 py-2.5 text-sm text-slate-500">
                  {normalizedSearch ? searchEmptyMessage : emptyMessage}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FilterBar({
  initialBrands = [],
  initialSegments = [],
  initialBodyStyles = [],
}) {
  const { language } = useLanguage();
  const { filters, updateFilters, driveType, setDriveType } = useFilters();
  const [openFilter, setOpenFilter] = useState(null);
  const brandOptions = initialBrands.map(({ brand }) => ({
    value: `brand:${brand}`,
    brand,
    model: "",
    label: brand,
  }));
  const modelOptions = initialBrands.flatMap(({ brand, models = [] }) =>
    models.map(({ id, model }) => ({
      value: `model:${id}`,
      brand,
      model,
      label: model,
    }))
  );
  const allBrandOptions = [...brandOptions, ...modelOptions];
  const selectedBrandOption = allBrandOptions.find(
    (option) => option.brand === filters.brand && option.model === (filters.model || "")
  );
  const segmentOptions = initialSegments.map((segment) => ({
    value: segment,
    label: getSegmentTranslation(language, segment, segmentLabels[segment] || segment),
  }));
  const bodyStyleOptions = initialBodyStyles.map((bodyStyle) => ({
    value: bodyStyle,
    label: getBodyStyleTranslation(language, bodyStyle, bodyStyleLabels[bodyStyle] || bodyStyle),
  }));

  return (
    <div className={`filter-panel relative rounded-[18px] border border-slate-200/80 bg-white p-3 shadow-[0_12px_35px_-24px_rgba(15,23,42,0.35)] sm:p-3.5 ${
      openFilter ? "z-40" : ""
    }`}>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 xl:grid-cols-6">
        <SearchableFilter
          id="brand-filter"
          label={getMessage(language, "brand")}
          allLabel={getMessage(language, "allBrands")}
          searchPlaceholder={getMessage(language, "searchBrands")}
          emptyMessage={getMessage(language, "noBrandsFound")}
          searchEmptyMessage={getMessage(language, "noModelsFound")}
          options={brandOptions}
          searchOptions={modelOptions}
          value={selectedBrandOption?.value || ""}
          onChange={(value) => {
            const option = allBrandOptions.find((item) => item.value === value);
            updateFilters((current) => ({
              ...current,
              brand: option?.brand || "",
              model: option?.model || "",
            }), "brand");
          }}
          language={language}
          isOpen={openFilter === "brand-filter"}
          setOpenFilter={setOpenFilter}
        />
        <SearchableFilter
          id="drive-filter"
          label={getMessage(language, "drivetrain")}
          allLabel={getMessage(language, "allDriveTypes")}
          searchPlaceholder={getMessage(language, "drivetrain")}
          emptyMessage={getMessage(language, "noMatchingCars")}
          searchEmptyMessage={getMessage(language, "noMatchingCars")}
          options={[
            { value: "awd", label: getMessage(language, "allWheelDrive") },
            { value: "fwd", label: getMessage(language, "frontWheelDrive") },
            { value: "rwd", label: getMessage(language, "rearWheelDrive") },
          ]}
          value={driveType === "all" ? "" : driveType}
          onChange={(value) => setDriveType(value || "all")}
          language={language}
          isOpen={openFilter === "drive-filter"}
          setOpenFilter={setOpenFilter}
        />
        <SearchableFilter
          id="segment-filter"
          label={getMessage(language, "segment")}
          allLabel={getMessage(language, "allSegments")}
          searchPlaceholder={getMessage(language, "searchSegments")}
          emptyMessage={getMessage(language, "noSegmentsFound")}
          options={segmentOptions}
          value={filters.segment}
          onChange={(segment) => updateFilters((current) => ({ ...current, segment }), "segment")}
          language={language}
          isOpen={openFilter === "segment-filter"}
          setOpenFilter={setOpenFilter}
        />
        <SearchableFilter
          id="body-style-filter"
          label={getMessage(language, "bodyStyle")}
          allLabel={getMessage(language, "allBodyStyles")}
          searchPlaceholder={getMessage(language, "searchBodyStyles")}
          emptyMessage={getMessage(language, "noBodyStylesFound")}
          options={bodyStyleOptions}
          value={filters.bodyStyle}
          onChange={(bodyStyle) => updateFilters((current) => ({ ...current, bodyStyle }), "bodyStyle")}
          language={language}
          isOpen={openFilter === "body-style-filter"}
          setOpenFilter={setOpenFilter}
        />
        <FilterSlider
          id="range-filter"
          label={getMessage(language, "rangeFilter")}
          value={filters.range}
          min={100}
          max={1000}
          formatValue={(value) => `${value} km`}
          onChange={(range) => updateFilters((current) => ({ ...current, range }), "range")}
        />
        <FilterSlider
          id="acceleration-filter"
          label={getMessage(language, "accelerationFilter")}
          value={filters.accel}
          min={2}
          max={15}
          step={0.1}
          formatValue={(value) => `${value} ${getMessage(language, "seconds")}`}
          onChange={(accel) => updateFilters((current) => ({ ...current, accel }), "accel")}
        />
      </div>
    </div>
  );
}