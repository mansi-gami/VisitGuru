import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./vender.css";

const FreelancerList = () => {
  const [freelancers, setFreelancers] = useState([]);
  const [filteredFreelancers, setFilteredFreelancers] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(30);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState("All");
  const [selectedPlanPrice, setSelectedPlanPrice] = useState("All");
  const [selectedNextPlan, setSelectedNextPlan] = useState("All");
  const [allCities, setAllCities] = useState([]);
  const [allPincodes, setAllPincodes] = useState([]);
  const [filteredPincodes, setFilteredPincodes] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [filteredCategories, setFilteredCategories] = useState([]);
  const [searchCity, setSearchCity] = useState("");
  const [searchPincode, setSearchPincode] = useState("");
  const [searchCategory, setSearchCategory] = useState("");
  const [searchShop, setSearchShop] = useState("");
  const [searchVendorId, setSearchVendorId] = useState("");
  const [searchMobile, setSearchMobile] = useState("");
  const [verifiedFilter, setVerifiedFilter] = useState("All");
  const [showDetails, setShowDetails] = useState({});
  const [isCityOpen, setIsCityOpen] = useState(false);
  const [isPincodeOpen, setIsPincodeOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState("Text");
  const [videoUrl, setVideoUrl] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const cityDropdownRef = useRef(null);
  const pincodeDropdownRef = useRef(null);
  const categoryDropdownRef = useRef(null);
  const shopDropdownRef = useRef(null);
  const [plans, setPlans] = useState([]);
  const [planPrices, setPlanPrices] = useState({});
  const [vendorData, setVendorData] = useState({});

  const [filters, setFilters] = useState({
    city: "",
    pincode: "",
    shopName: "",
    daysLeft: "",
    category: "",
    startDate: "",
    expiryDate: "",
    vendorId: "",
    mobile: "",
    nextPlan: "",
    createdFrom: "",
    createdTo: "",
  });

  const VALID_NEXT_PLANS = ["Gold", "Silver", "Platinum"];

  const getCurrentAndNextPlan = (subscriptionData) => {
    if (!Array.isArray(subscriptionData) || subscriptionData.length === 0) {
      return { currentPlan: null, nextPlan: null };
    }

    const sortedSubscriptions = subscriptionData.sort(
      (a, b) => new Date(a.startDate) - new Date(b.startDate)
    );

    const activePlan = sortedSubscriptions.find(sub => sub.isActive);

    let currentPlan = activePlan;
    if (!currentPlan) {
      currentPlan = sortedSubscriptions[sortedSubscriptions.length - 1];
    }

    const activeIndex = sortedSubscriptions.findIndex(sub => sub._id === currentPlan._id);
    let nextPlan = null;

    for (let i = activeIndex + 1; i < sortedSubscriptions.length; i++) {
      const plan = sortedSubscriptions[i];
      const planName = plan.planName || "";
      if (planName && !planName.includes("Free") && VALID_NEXT_PLANS.some(p => planName.includes(p))) {
        nextPlan = planName;
        break;
      }
    }

    return { currentPlan, nextPlan };
  };

  const calculateDaysLeft = (startDate) => {
    if (!startDate) return 0;
    const planDuration = 30;
    const start = new Date(startDate);
    const end = new Date(start);
    end.setDate(start.getDate() + planDuration);
    const now = new Date();
    const diffTime = end - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const res = await fetch("https://visitguru.in/api/v1/plans/price");
        const data = await res.json();
        if (data.success) {
          setPlans(data.data);
          const planMap = {};
          data.data.forEach(plan => {
            const key = plan.name;
            if (!planMap[key]) planMap[key] = [];
            planMap[key].push(`${plan.discountedPrice} (updated)`);
          });
          setPlanPrices(planMap);
        }
      } catch (error) {
        console.error("API error fetching plans:", error.message);
      }
    };
    fetchPlans();
    fetchFreelancers();
  }, []);

  const fetchFreelancers = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("Authentication token is missing. Please log in again.");
        return;
      }
      const res = await axios.get(
        "https://visitguru.in/api/v1/subscription/freelancers/plans",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.success) {
        const freelancerData = res.data.data || [];
        const processedFreelancers = freelancerData.map(freelancer => {
          const { currentPlan, nextPlan } = getCurrentAndNextPlan(freelancer.subscriptionData || []);

          return {
            ...freelancer,
            currentPlan: currentPlan || { planName: "Free", startDate: null },
            nextPlan,
            daysLeft: currentPlan ? calculateDaysLeft(currentPlan.startDate) : 0,
          };
        });

        const sortedFreelancers = processedFreelancers.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );

        setFreelancers(sortedFreelancers);
        setFilteredFreelancers(sortedFreelancers);

        const cities = new Set(sortedFreelancers.flatMap(f => f.city || []));
        const pincodes = new Set(sortedFreelancers.map(f => String(f.pincode)).filter(Boolean));
        const categories = new Set(sortedFreelancers.flatMap(f => f.category || []));

        setAllCities(["All", ...Array.from(cities)]);
        setAllPincodes(["All", ...Array.from(pincodes)]);
        setAllCategories(["All", ...Array.from(categories)]);
      } else {
        toast.error("Failed to load freelancers.");
      }
    } catch (err) {
      console.error("Error fetching freelancers:", err);
      toast.error("Error fetching freelancers: " + err.message);
    }
  };

  const handleStatusFilter = (status) => {
    setVerifiedFilter(status);
    applyFilters({ verifiedFilter: status });
  };

  const fetchCompletedTasksForVendor = async (vendorId) => {
    try {
      const res = await fetch(
        "https://visitguru.in/api/v1/bookservice/completedTasklist",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ shopID: vendorId }),
        }
      );
      const data = await res.json();
      if (data.success) {
        return {
          tasks: Array.isArray(data.data) ? data.data : [],
          completedTasksCount: data.totalCompletedTasks || 0,
          completedTasksTotalEarning: data.completedEarnings || 0,
        };
      }
      return { tasks: [], completedTasksCount: 0, completedTasksTotalEarning: 0 };
    } catch (error) {
      console.error(`Task fetch failed for vendor ${vendorId}:`, error);
      return { tasks: [], completedTasksCount: 0, completedTasksTotalEarning: 0 };
    }
  };

  const handleToggleDetails = async (id) => {
    setShowDetails(prev => ({ ...prev, [id]: !prev[id] }));
    if (!showDetails[id] && !vendorData[id]) {
      const data = await fetchCompletedTasksForVendor(id);
      setVendorData(prev => ({ ...prev, [id]: data }));
    }
  };

  const getPlanPrice = (planName) => {
    if (!planName || plans.length === 0) return "0";
    const planParts = planName.split(" ");
    const baseName = planParts[0];
    const price = planParts.length > 1 ? parseInt(planParts[1]) : null;
    const planObj = plans.find(p => p.name === baseName && (!price || p.discountedPrice === price));
    return planObj ? planObj.discountedPrice : "0";
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      [cityDropdownRef, pincodeDropdownRef, categoryDropdownRef, shopDropdownRef].forEach(ref => {
        if (ref.current && !ref.current.contains(event.target)) {
          if (ref === cityDropdownRef) setIsCityOpen(false);
          if (ref === pincodeDropdownRef) setIsPincodeOpen(false);
          if (ref === categoryDropdownRef) setIsCategoryOpen(false);
          if (ref === shopDropdownRef) setIsShopOpen(false);
        }
      });
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const lowerSearch = searchPincode.toLowerCase();
    const filtered = allPincodes.filter(p => p.toString().toLowerCase().includes(lowerSearch));
    setFilteredPincodes(searchPincode.trim() === "" ? allPincodes : filtered);
  }, [searchPincode, allPincodes]);

  useEffect(() => {
    const lowerSearch = searchCategory.toLowerCase();
    const filtered = allCategories.filter(cat => cat.toLowerCase().includes(lowerSearch));
    setFilteredCategories(searchCategory.trim() === "" ? allCategories : filtered);
  }, [searchCategory, allCategories]);

  const filteredCities = allCities.filter(city => city.toLowerCase().includes(searchCity.toLowerCase()));
  const filteredShops = freelancers
    .filter(f => f.shopName?.toLowerCase().includes(searchShop.toLowerCase()))
    .map(f => ({ value: f.shopName, label: f.shopName }));

  const applyFilters = (updatedFilters = {}) => {
    const currentFilters = { ...filters, ...updatedFilters, verifiedFilter };
    let filtered = [...freelancers];

    if (selectedPlan !== "All") {
      filtered = filtered.filter(f => {
        const currentPlanBase = f.currentPlan?.planName || f.currentPlan?.name || "Free";
        const currentPrice = f.currentPlan?.discountedPrice || getPlanPrice(currentPlanBase);
        const baseMatches = currentPlanBase === selectedPlan || currentPlanBase.startsWith(selectedPlan);
        if (selectedPlanPrice !== "All") {
          const selectedPriceStr = selectedPlanPrice.replace(' (updated)', '');
          return baseMatches && currentPrice.toString() === selectedPriceStr;
        }
        return baseMatches;
      });
    }

    if (selectedNextPlan !== "All") {
      filtered = filtered.filter(f => f.nextPlan === selectedNextPlan);
    }

    if (currentFilters.city) {
      filtered = filtered.filter(f => f.city?.[0] === currentFilters.city);
    }

    if (currentFilters.pincode) {
      filtered = filtered.filter(f => String(f.pincode) === currentFilters.pincode);
    }

    if (currentFilters.shopName) {
      const term = currentFilters.shopName.toLowerCase();
      filtered = filtered.filter(f =>
        f.shopName?.toLowerCase().includes(term) ||
        String(f.vendorID || "").toLowerCase().includes(term) ||
        `${f.firstName || ""} ${f.lastName || ""}`.toLowerCase().includes(term) ||
        f.mobile?.toString().includes(term)
      );
    }

    if (currentFilters.vendorId) {
      filtered = filtered.filter(f => String(f.vendorID || "").toLowerCase() === currentFilters.vendorId.toLowerCase());
    }

    if (currentFilters.mobile) {
      filtered = filtered.filter(f => f.mobile?.toString().includes(currentFilters.mobile));
    }

    if (currentFilters.verifiedFilter !== "All") {
      filtered = filtered.filter(f => {
        const status = (f.currentPlan?.planStatus || f.planStatus || "").toLowerCase();
        return currentFilters.verifiedFilter === "Verified" ? status === "verified" : status === "pending";
      });
    }

    if (currentFilters.daysLeft !== "") {
      filtered = filtered.filter(f => f.daysLeft <= Number(currentFilters.daysLeft));
    }

    if (currentFilters.category) {
      filtered = filtered.filter(f => f.category?.includes(currentFilters.category));
    }

    if (currentFilters.startDate || currentFilters.expiryDate) {
      filtered = filtered.filter(f => {
        if (!f.currentPlan?.startDate) return false;
        const planStart = new Date(f.currentPlan.startDate);
        planStart.setHours(0, 0, 0, 0);

        const from = currentFilters.startDate ? new Date(currentFilters.startDate) : null;
        const to = currentFilters.expiryDate ? new Date(currentFilters.expiryDate) : null;

        if (from) { from.setHours(0, 0, 0, 0); if (planStart < from) return false; }
        if (to) { to.setHours(23, 59, 59, 999); if (planStart > to) return false; }

        return true;
      });
    }

    if (currentFilters.createdFrom || currentFilters.createdTo) {
      filtered = filtered.filter(f => {
        if (!f.createdAt) return false;
        const createdDate = new Date(f.createdAt);
        createdDate.setHours(0, 0, 0, 0);

        const from = currentFilters.createdFrom ? new Date(currentFilters.createdFrom) : null;
        const to = currentFilters.createdTo ? new Date(currentFilters.createdTo) : null;

        if (from) { from.setHours(0, 0, 0, 0); if (createdDate < from) return false; }
        if (to) { to.setHours(23, 59, 59, 999); if (createdDate > to) return false; }

        return true;
      });
    }

    setFilteredFreelancers(filtered);
    setTotalPages(Math.ceil(filtered.length / limit) || 1);
    setPage(1);
  };

  useEffect(() => {
    applyFilters();
  }, [selectedPlan, selectedPlanPrice, selectedNextPlan, verifiedFilter, filters, freelancers, plans]);

  const paginatedFreelancers = filteredFreelancers.slice((page - 1) * limit, page * limit);

  const exportToPDF = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    doc.setFontSize(14);
    doc.text("Freelancer List", 14, 15);

    const tableColumn = [
      "#", "Vendor ID", "Name", "Shop Name", "Mobile", "City", "Pincode",
      "Plan", "Days Left", "Status", "Next Plan", "Total Tasks", "Completed Tasks",
      "Total Earnings", "Total Employees", "Categories"
    ];

    const tableRows = filteredFreelancers.map((f, i) => {
      const planName = f.currentPlan?.planName || "Free";
      const planPrice = getPlanPrice(planName);
      const status = f.currentPlan?.isActive ? "Active" : "Inactive";

      return [
        i + 1,
        f.vendorID || "N/A",
        `${f.firstName || ""} ${f.lastName || ""}`.trim() || "N/A",
        f.shopName || "N/A",
        f.mobile || "N/A",
        f.city?.[0] || "N/A",
        f.pincode || "N/A",
        `${planName} ${planPrice}`,
        f.daysLeft > 0 ? f.daysLeft : "-",
        status,
        f.nextPlan || "-",
        f.totalTask || 0,
        vendorData[f._id]?.completedTasksCount || 0,
        `₹${vendorData[f._id]?.completedTasksTotalEarning || 0}`,
        f.totalEmployee || 0,
        f.category?.join(", ") || "N/A",
      ];
    });

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 20,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [40, 116, 166] },
    });
    doc.save("Subscription.pdf");
  };

  const onCityChange = (city) => {
    setFilters(prev => ({ ...prev, city: city === "All" ? "" : city }));
    setIsCityOpen(false); setSearchCity("");
  };

  const onPincodeChange = (pincode) => {
    setFilters(prev => ({ ...prev, pincode: pincode === "All" ? "" : pincode }));
    setIsPincodeOpen(false); setSearchPincode("");
  };

  const onCategoryChange = (category) => {
    setFilters(prev => ({ ...prev, category: category === "All" ? "" : category }));
    setIsCategoryOpen(false); setSearchCategory("");
  };

  const handleVendorIdChange = (e) => {
    const value = e.target.value;
    setFilters(prev => ({ ...prev, vendorId: value }));
    setSearchVendorId(value);
  };

  const handleMobileChange = (e) => {
    const value = e.target.value;
    setFilters(prev => ({ ...prev, mobile: value }));
    setSearchMobile(value);
  };

  const validateUrl = (url) => {
    try { new URL(url); return true; } catch { return false; }
  };

  const handleSelectFreelancer = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]);
  };

  const handleSelectAll = (e) => {
    setSelectedIds(e.target.checked ? [...filteredFreelancers.map(f => f._id)] : []);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title || !message || !type || selectedIds.length === 0) {
      toast.error("Please fill all required fields and select at least one vendor.");
      return;
    }
    if (type === "Video" && (!videoUrl || !validateUrl(videoUrl))) {
      toast.error("Please enter a valid video URL.");
      return;
    }

    const payload = { title, body: message, type, selectedIds };
    if (type === "Video") payload.videoUrl = videoUrl;

    try {
      const response = await axios.post(
        "https://visitguru.in/api/v1/notification/notify",
        payload,
        { headers: { "Content-Type": "application/json" } }
      );

      if (response.data.success) {
        toast.success(`Notification sent to ${response.data.history?.totalSent || selectedIds.length} vendor(s)!`);
        setShowForm(false);
        setTitle(""); setMessage(""); setVideoUrl(""); setType("Text"); setSelectedIds([]);
      } else {
        toast.error(`Failed: ${response.data.message}`);
      }
    } catch (err) {
      toast.error(`Error: ${err.response?.data?.message || err.message}`);
    }
  };

  return (
    <div className="relative flex flex-col min-w-0 break-words bg-white w-full mb-6 shadow-lg rounded">
      <ToastContainer />
      <div className="px-4 py-3 border-b">
        <h2 className="font-semibold text-base text-blueGray-700 mb-2">
          Freelancers <span className="ml-2 text-sm text-blueGray">(Total: {filteredFreelancers.length})</span>
          <button onClick={exportToPDF} className="float-right bg-[#0884c4] text-white px-4 py-2 rounded">Download</button>
        </h2>

        <div className="flex flex-wrap gap-4 mb-4">
          {/* Plan Filter */}
          <div className="w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">Plan</label>
            <select
              value={selectedPlan}
              onChange={(e) => {
                setSelectedPlan(e.target.value);
                setSelectedPlanPrice("All");
              }}
              className="w-full px-3 py-1 border rounded text-sm"
              style={{ height: "38px" }}
            >
              <option value="All">All Plans</option>
              {Object.keys(planPrices).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {selectedPlan !== "All" && selectedPlan !== "Free" && selectedPlan !== "SilverFree" && (
            <div className="w-1/5">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {selectedPlan} Prices
              </label>
              <select
                value={selectedPlanPrice}
                onChange={(e) => setSelectedPlanPrice(e.target.value)}
                className="w-full px-3 py-1 border rounded text-sm"
                style={{ height: "38px" }}
              >
                <option value="All">All Prices</option>
                {planPrices[selectedPlan]?.map((price, index) => (
                  <option key={index} value={price}>
                    {price}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">Next Plan</label>
            <select value={selectedNextPlan} onChange={(e) => setSelectedNextPlan(e.target.value)} className="w-full px-3 py-1 border rounded text-sm" style={{ height: "38px" }}>
              <option value="All">All Next Plans</option>
              {VALID_NEXT_PLANS.map(plan => (
                <option key={plan} value={plan}>{plan}</option>
              ))}
            </select>
          </div>

          <div className="relative w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">Created From</label>
            <input
              type="date"
              value={filters.createdFrom}
              onChange={(e) => setFilters(prev => ({ ...prev, createdFrom: e.target.value }))}
              className="w-full px-3 py-1 border border-blueGray-200 rounded text-sm focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
            />
          </div>

          <div className="relative w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">Created To</label>
            <input
              type="date"
              value={filters.createdTo}
              onChange={(e) => setFilters(prev => ({ ...prev, createdTo: e.target.value }))}
              className="w-full px-3 py-1 border border-blueGray-200 rounded text-sm focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
            />
          </div>

          <div className="relative w-1/5" ref={cityDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">City/Village</label>
            <div
              className="w-full px-3 py-1 border border-blueGray-200 rounded cursor-pointer focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
              onClick={() => {
                setIsCityOpen((prev) => !prev);
                setIsPincodeOpen(false);
                setIsCategoryOpen(false);
                setIsShopOpen(false);
              }}
            >
              {filters.city || "Select City"}
            </div>
            {isCityOpen && (
              <div className="absolute z-10 bg-white border border-blueGray-200 mt-1 w-full rounded shadow-lg" style={{ maxHeight: "300px", overflowY: "auto" }}>
                <input
                  type="text"
                  placeholder="Search city..."
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  className="w-full px-3 py-2 border-b border-blueGray-200 focus:outline-none"
                />
                <ul>
                  <li className="px-3 py-2 hover:bg-blue-100 cursor-pointer font-semibold" onClick={() => onCityChange("All")}>All Cities</li>
                  {filteredCities.length > 0 ? filteredCities.map((city, index) => (
                    <li key={index} className="px-3 py-2 hover:bg-blue-100 cursor-pointer" onClick={() => onCityChange(city)}>{city}</li>
                  )) : <li className="px-3 py-2 text-gray-500">No cities found</li>}
                </ul>
              </div>
            )}
          </div>

          <div className="relative w-1/5" ref={pincodeDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
            <div
              className="w-full px-3 py-1 border border-blueGray-200 rounded cursor-pointer focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
              onClick={() => {
                setIsPincodeOpen((prev) => !prev);
                setIsCityOpen(false);
                setIsCategoryOpen(false);
                setIsShopOpen(false);
              }}
            >
              {filters.pincode || "Select Pincode"}
            </div>
            {isPincodeOpen && (
              <div className="absolute z-10 bg-white border border-blueGray-200 mt-1 w-full rounded shadow-lg" style={{ maxHeight: "300px", overflowY: "auto" }}>
                <input
                  type="text"
                  placeholder="Search pincode..."
                  value={searchPincode}
                  onChange={(e) => setSearchPincode(e.target.value)}
                  className="w-full px-3 py-2 border-b border-blueGray-200 focus:outline-none"
                />
                <ul>
                  <li className="px-3 py-2 hover:bg-blue-100 cursor-pointer font-semibold" onClick={() => onPincodeChange("All")}>All Pincodes</li>
                  {filteredPincodes.length > 0 ? filteredPincodes.map((pincode, index) => (
                    <li key={index} className="px-3 py-2 hover:bg-blue-100 cursor-pointer" onClick={() => onPincodeChange(pincode)}>{pincode}</li>
                  )) : <li className="px-3 py-2 text-gray-500">No pincodes found</li>}
                </ul>
              </div>
            )}
          </div>

          <div className="relative w-1/5" ref={categoryDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <div
              className="w-full px-3 py-1 border border-blueGray-200 rounded cursor-pointer focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
              onClick={() => {
                setIsCategoryOpen((prev) => !prev);
                setIsCityOpen(false);
                setIsPincodeOpen(false);
                setIsShopOpen(false);
              }}
            >
              {filters.category || "Select Category"}
            </div>
            {isCategoryOpen && (
              <div className="absolute z-10 bg-white border border-blueGray-200 mt-1 w-full rounded shadow-lg" style={{ maxHeight: "300px", overflowY: "auto" }}>
                <input
                  type="text"
                  placeholder="Search category..."
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="w-full px-3 py-2 border-b border-blueGray-200 focus:outline-none"
                />
                <ul>
                  <li className="px-3 py-2 hover:bg-blue-100 cursor-pointer font-semibold" onClick={() => onCategoryChange("All")}>All Categories</li>
                  {filteredCategories.length > 0 ? filteredCategories.map((category, index) => (
                    <li key={index} className="px-3 py-2 hover:bg-blue-100 cursor-pointer" onClick={() => onCategoryChange(category)}>{category}</li>
                  )) : <li className="px-3 py-2 text-gray-500">No categories found</li>}
                </ul>
              </div>
            )}
          </div>

          <div className="relative w-1/5" ref={shopDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Shop Name</label>
            <div
              className="w-full px-3 py-1 border border-blueGray-200 rounded cursor-pointer focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
              onClick={() => {
                setIsShopOpen((prev) => !prev);
                setIsCityOpen(false);
                setIsPincodeOpen(false);
                setIsCategoryOpen(false);
              }}
            >
              {filters.shopName || "Select Shop"}
            </div>
            {isShopOpen && (
              <div className="absolute z-10 bg-white border border-blueGray-200 mt-1 w-full rounded shadow-lg" style={{ maxHeight: "300px", overflowY: "auto" }}>
                <input
                  type="text"
                  placeholder="Search shop..."
                  value={searchShop}
                  onChange={(e) => setSearchShop(e.target.value)}
                  className="w-full px-3 py-2 border-b border-blueGray-200 focus:outline-none"
                />
                <ul>
                  <li className="px-3 py-2 hover:bg-blue-100 cursor-pointer font-semibold" onClick={() => {
                    setFilters((prev) => ({ ...prev, shopName: "" }));
                    setIsShopOpen(false);
                    setSearchShop("");
                    setPage(1);
                  }}>All Shops</li>
                  {filteredShops.length > 0 ? filteredShops.map((shop) => (
                    <li key={shop.value} className="px-3 py-2 hover:bg-blue-100 cursor-pointer" onClick={() => {
                      setFilters((prev) => ({ ...prev, shopName: shop.value }));
                      setIsShopOpen(false);
                      setSearchShop("");
                      setPage(1);
                    }}>{shop.label}</li>
                  )) : <li className="px-3 py-2 text-gray-500">No shops found</li>}
                </ul>
              </div>
            )}
          </div>

          <div className="relative w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">Vendor ID</label>
            <input
              type="text"
              value={searchVendorId}
              onChange={handleVendorIdChange}
              placeholder="Enter Vendor ID"
              className="w-full px-3 py-1 border border-blueGray-200 rounded text-sm focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
            />
          </div>

          <div className="relative w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">Mobile No</label>
            <input
              type="text"
              value={searchMobile}
              onChange={handleMobileChange}
              placeholder="Enter Mobile No"
              className="w-full px-3 py-1 border border-blueGray-200 rounded text-sm focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
            />
          </div>

          <div className="relative w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              className="w-full px-3 py-1 border border-blueGray-200 rounded text-sm focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
            />
          </div>

          <div className="relative w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
            <input
              type="date"
              value={filters.expiryDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, expiryDate: e.target.value }))}
              className="w-full px-3 py-1 border border-blueGray-200 rounded text-sm focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
            />
          </div>

          <div className="relative w-1/5">
            <label className="block text-sm font-medium text-gray-700 mb-1">Days Left</label>
            <input
              type="number"
              placeholder="Days Left"
              min="0"
              value={filters.daysLeft}
              onChange={(e) => setFilters((prev) => ({ ...prev, daysLeft: e.target.value }))}
              className="w-full px-3 py-1 border border-blueGray-200 rounded text-sm focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
            />
          </div>

          <div className="relative w-1/5 mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={verifiedFilter}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="w-full px-3 py-1 border border-blueGray-200 rounded text-sm focus:outline-none focus:ring-blueGray"
              style={{ height: "38px" }}
            >
              <option value="All">All</option>
              <option value="Verified">Verified</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded shadow">
          <div className="bg-blue-600 text-white p-3 font-semibold" style={{ color: "black" }}>
            Total Freelancers ({filteredFreelancers.length})
            <button
              onClick={() => setShowForm((prev) => !prev)}
              style={{
                backgroundColor: "#0884c4",
                float: "right",
                width: "100px",
                height: "35px",
                color: "#fff",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
              }}
            >
              {showForm ? "Close" : "Send"}
            </button>
            {showForm && (
              <div className="absolute z-20 bg-white border border-blueGray-200 mt-2 w-80 rounded shadow-lg p-4">
                <form onSubmit={handleSend}>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-blueGray-700 mb-1">Notification Title</label>
                    <input
                      type="text"
                      className="w-full border border-blueGray-200 rounded text-sm px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                      placeholder="Enter notification title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-black mb-1">Notification Type</label>
                    <select
                      className="w-full border border-blueGray-200 rounded text-sm px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                      value={type}
                      onChange={(e) => {
                        setType(e.target.value);
                        setVideoUrl("");
                      }}
                      required
                    >
                      <option value="Text">Text</option>
                      <option value="Video">Video</option>
                    </select>
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-black mb-1">Message</label>
                    <textarea
                      rows={4}
                      className="w-full p-2 border border-gray-300 rounded-md resize-none focus:ring-2 focus:ring-blue-500 outline-none text-black"
                      placeholder="Type your message..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                  </div>
                  {type === "Video" && (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-black mb-1">Video URL</label>
                      <input
                        type="url"
                        className="w-full border border-black rounded text-sm px-3 py-1 text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="https://example.com/video.mp4"
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                      />
                    </div>
                  )}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-blueGray-700 mb-1">Selected Vendors ({selectedIds.length})</label>
                    <p className="text-sm text-gray-500">
                      {selectedIds.length > 0 ? `${selectedIds.length} vendor(s) selected` : "No vendors selected"}
                    </p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      style={{
                        backgroundColor: "#0884c4",
                        width: "80px",
                        height: "35px",
                        color: "#fff",
                        border: "none",
                        borderRadius: "5px",
                        cursor: "pointer",
                        marginRight: "10px",
                      }}
                      type="button"
                      className="bg-gray-200 text-blueGray-700 px-3 py-1 rounded text-sm hover:bg-gray-300"
                      onClick={() => {
                        setShowForm(false);
                        setTitle("");
                        setVideoUrl("");
                        setMessage("");
                        setType("Text");
                        setSelectedIds([]);
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      style={{
                        backgroundColor: "#0884c4",
                        width: "80px",
                        height: "35px",
                        color: "#fff",
                        border: "none",
                        borderRadius: "5px",
                        cursor: "pointer",
                      }}
                      type="submit"
                      className="bg-[#0884c4] text-white px-3 py-1 rounded text-sm hover:bg-[#06679a]"
                    >
                      Submit
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border border-gray-200">
                <thead className="bg-gray-100 text-gray-700 uppercase text-xs">
                  <tr>
                    <th className="px-3 py-2 border">#</th>
                    <th className="px-3 py-2 border">Vendor ID</th>
                    <th className="px-3 py-2 border">Avatar</th>
                    <th className="px-3 py-2 border">Name</th>
                    <th className="px-3 py-2 border">City/Village</th>
                    <th className="px-3 py-2 border">Plan</th>
                    <th className="px-3 py-2 border">Days Left</th>
                    <th className="px-3 py-2 border">Next Plan</th>
                    <th className="px-3 py-2 border">Actions</th>
                    <th className="px-3 py-2 border">
                      <input
                        type="checkbox"
                        style={{
                          width: "18px",
                          height: "18px",
                          accentColor: "#11ADA3",
                          border: "2px solid #ccc",
                          borderRadius: "6px",
                          boxShadow: "0 2px 4px rgba(0,0,0,0.3), inset 0 -2px 4px rgba(0,0,0,0.2)",
                          transform: "scale(1)",
                          transition: "all 0.2s ease-in-out",
                          cursor: "pointer",
                        }}
                        checked={filteredFreelancers.length > 0 && filteredFreelancers.every((f) => selectedIds.includes(f._id))}
                        onChange={handleSelectAll}
                        onMouseOver={(e) => (e.target.style.transform = "scale(1.1)")}
                        onMouseOut={(e) => (e.target.style.transform = "scale(1)")}
                      />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedFreelancers.length > 0 ? (
                    paginatedFreelancers.map((f, index) => {
                      const currentPlan = f.currentPlan || { planName: "Free", daysLeft: 0 };
                      const planDisplayName = `${currentPlan.planName || "Free"} ${currentPlan.discountedPrice || getPlanPrice(currentPlan.planName)}`;
                      return (
                        <React.Fragment key={f._id}>
                          <tr className="border-b hover:bg-gray-50">
                            <td className="px-3 py-2 border">{(page - 1) * limit + index + 1}</td>
                            <td className="px-3 py-2 border">{f.vendorID || "N/A"}</td>
                            <td className="px-3 py-2 border">
                              <img
                                src={`https://ui-avatars.com/api/?name=${f.firstName || "User"}&background=random`}
                                alt="avatar"
                                className="w-8 h-8 rounded-full"
                              />
                            </td>
                            <td className="px-3 py-2 border">{f.firstName} {f.lastName}</td>
                            <td className="px-3 py-2 border">{f.city?.[0] || "-"}</td>
                            <td className="px-3 py-2 border">{planDisplayName}</td>
                            <td className="px-3 py-2 border">{currentPlan.daysLeft > 0 ? currentPlan.daysLeft : "-"}</td>
                            <td className="px-3 py-2 border">{f.nextPlan || "-"}</td>
                            <td className="px-3 py-2 border">
                              <button
                                onClick={() => handleToggleDetails(f._id)}
                                className="bg-[#0884c4] text-white px-3 py-1 rounded w-20 text-xs" style={{ backgroundColor: "#0884c4" }}
                              >
                                {showDetails[f._id] ? "HIDE" : "VIEW"}
                              </button>
                            </td>
                            <td className="px-3 py-2 border">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(f._id)}
                                onChange={() => handleSelectFreelancer(f._id)}
                                style={{
                                  width: "18px",
                                  height: "18px",
                                  accentColor: "#11ADA3",
                                  border: "2px solid #ccc",
                                  borderRadius: "6px",
                                  boxShadow: "0 2px 4px rgba(0,0,0,0.3), inset 0 -2px 4px rgba(0,0,0,0.2)",
                                  transform: "scale(1)",
                                  transition: "all 0.2s ease-in-out",
                                  cursor: "pointer",
                                }}
                                onMouseOver={(e) => (e.target.style.transform = "scale(1.1)")}
                                onMouseOut={(e) => (e.target.style.transform = "scale(1)")}
                              />
                            </td>
                          </tr>

                          {/* EXPANDED DETAILS */}
                          {showDetails[f._id] && (
                            <tr>
                              <td colSpan="10" className="bg-gray-50 text-xs px-3 py-2">
                                <div className="space-y-1">
                                  <p><strong>Vendor ID:</strong> {f.vendorID || "N/A"}</p>
                                  <p><strong>User:</strong> {f.firstName} {f.lastName}</p>
                                  <p><strong>Mobile:</strong> {f.mobile || "N/A"}</p>
                                  <p><strong>Address:</strong> {f.address || "-"}</p>
                                  <p><strong>Pincode:</strong> {f.pincode || "-"}</p>
                                  <p><strong>Email:</strong> {f.email || "-"}</p>
                                  <p><strong>Shop Name:</strong> {f.shopName || "-"}</p>
                                  <p><strong>City/Village:</strong> {f.city?.join(", ") || "-"}</p>
                                  <p><strong>Price:</strong> ₹{getPlanPrice(currentPlan.planName)}</p>
                                  <p><strong>Category:</strong> {f.category?.join(", ") || "-"}</p>
                                  <p><strong>Subscription:</strong> {planDisplayName}</p>
                                  <p><strong>Next Plan:</strong> {f.nextPlan || "None"}</p>
                                  <p><strong>Start Date:</strong> {currentPlan.startDate ? new Date(currentPlan.startDate).toLocaleDateString() : "-"}</p>
                                  <p><strong>Expiry Date:</strong> {currentPlan.expiryDate ? new Date(currentPlan.expiryDate).toLocaleDateString() : "-"}</p>
                                  <p><strong>Plan Status:</strong> {f.planStatus?.charAt(0).toUpperCase() + f.planStatus?.slice(1) || "Unknown"}</p>
                                  <p><strong>Days Left:</strong> {currentPlan.daysLeft > 0 ? currentPlan.daysLeft : "-"}</p>
                                  <p><strong>Total Tasks:</strong> {f.totalTask || 0}</p>
                                  <p><strong>Completed Tasks:</strong> {vendorData[f._id]?.completedTasksCount || 0}</p>
                                  <p><strong>Total Earnings:</strong> ₹{vendorData[f._id]?.completedTasksTotalEarning || 0}</p>
                                  <p><strong>Total Employees:</strong> {f.totalEmployee || 0}</p>
                                  <p><strong>Created At:</strong> {new Date(f.createdAt).toLocaleString()}</p>
                                  <p><strong>Updated At:</strong> {f.updatedAt ? new Date(f.updatedAt).toLocaleString() : "-"}</p>

                                  {/* Employee & Plan History Tables Side-by-Side */}
                                  <div style={{ display: "flex", gap: "16px", marginTop: "8px" }}>
                                    {/* Employee Table */}
                                    <div style={{ flex: 1, border: "1px solid #e5e7eb", borderRadius: "4px", overflow: "hidden" }}>
                                      <table className="min-w-full text-sm">
                                        <thead className="sticky top-0 bg-blueGray-100 text-left">
                                          <tr>
                                            <th className="px-4 py-2 border-b border-blueGray-200">Employee No.</th>
                                            <th className="px-4 py-2 border-b border-blueGray-200">Employee Name</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {Array.isArray(f.employeeNames) && f.employeeNames.length > 0 ? (
                                            f.employeeNames.map((name, idx) => (
                                              <tr key={idx}>
                                                <td className="px-4 py-2 border-b border-blueGray-100">{idx + 1}</td>
                                                <td className="px-4 py-2 border-b border-blueGray-100">{name}</td>
                                              </tr>
                                            ))
                                          ) : (
                                            <tr>
                                              <td colSpan="2" className="px-4 py-2 text-center border-b border-blueGray-100">N/A</td>
                                            </tr>
                                          )}
                                        </tbody>
                                      </table>
                                    </div>

                                    {/* Plan History Table - ONLY EXPIRED PLANS */}
                                    <div style={{ flex: 1, border: "1px solid #e5e7eb", borderRadius: "4px", overflow: "hidden" }}>
                                      <div style={{ backgroundColor: "#f3f4f6", padding: "8px 16px", fontWeight: "600", fontSize: "12px" }}>
                                        Plan History
                                      </div>
                                      <div style={{ maxHeight: "96px", overflowY: "auto" }}>
                                        <table className="min-w-full text-xs">
                                          <thead>
                                            <tr style={{ backgroundColor: "#f9fafb" }}>
                                              <th className="px-2 py-1 text-left border-b" style={{ fontSize: "11px" }}>ID</th>
                                              <th className="px-2 py-1 text-left border-b" style={{ fontSize: "11px" }}>Plan</th>
                                              <th className="px-2 py-1 text-left border-b" style={{ fontSize: "11px" }}>Price</th>
                                              <th className="px-2 py-1 text-left border-b" style={{ fontSize: "11px" }}>Start</th>
                                              <th className="px-2 py-1 text-left border-b" style={{ fontSize: "11px" }}>End</th>
                                              <th className="px-2 py-1 text-left border-b" style={{ fontSize: "11px" }}>Status</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {Array.isArray(f.subscriptionData) && f.subscriptionData.length > 0 ? (
                                              f.subscriptionData
                                                .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
                                                .filter(plan => new Date(plan.expiryDate) < new Date()) // Only Expired
                                                .map((plan) => {
                                                  const price = plan.planSnapshot?.discountedPrice || 0;
                                                  return (
                                                    <tr key={plan._id} style={{ backgroundColor: "#fee2e2" }}>
                                                      <td className="px-2 py-1 border-b" title={plan._id} style={{ fontSize: "11px" }}>
                                                        {plan._id.slice(-6)}
                                                      </td>
                                                      <td className="px-2 py-1 border-b" style={{ fontSize: "11px" }}>{plan.planName}</td>
                                                      <td className="px-2 py-1 border-b" style={{ fontSize: "11px" }}>₹{price}</td>
                                                      <td className="px-2 py-1 border-b" style={{ fontSize: "11px" }}>
                                                        {new Date(plan.startDate).toLocaleDateString()}
                                                      </td>
                                                      <td className="px-2 py-1 border-b" style={{ fontSize: "11px" }}>
                                                        {new Date(plan.expiryDate).toLocaleDateString()}
                                                      </td>
                                                      <td className="px-2 py-1 border-b" style={{ fontSize: "11px" }}>
                                                        <span style={{
                                                          padding: "2px 6px",
                                                          borderRadius: "4px",
                                                          fontSize: "10px",
                                                          color: "white",
                                                          backgroundColor: "#dc2626"
                                                        }}>
                                                          Expired
                                                        </span>
                                                      </td>
                                                    </tr>
                                                  );
                                                })
                                            ) : (
                                              <tr>
                                                <td colSpan="6" className="px-2 py-1 text-center text-gray-500">No expired plans</td>
                                              </tr>
                                            )}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="10" className="text-center p-4 text-gray-400">
                        No freelancers found for selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center mt-3">
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="bg-gray-200 px-3 py-1 rounded disabled:opacity-50"
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                className="bg-gray-200 px-3 py-1 rounded disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FreelancerList;