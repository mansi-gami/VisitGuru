import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const Vendors = () => {
  const [vendors, setVendors] = useState([]);
  const [filteredVendors, setFilteredVendors] = useState([]);
  const [cities, setCities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pincodes, setPincodes] = useState([]);
  const [filteredPincodes, setFilteredPincodes] = useState([]);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [vendorTasksInfo, setVendorTasksInfo] = useState({});
  const [showDetails, setShowDetails] = useState({});
  const [page, setPage] = useState(1);
  const [searchCity, setSearchCity] = useState("");
  const [searchPincode, setSearchPincode] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isCityOpen, setIsCityOpen] = useState(false);
  const [isPincodeOpen, setIsPincodeOpen] = useState(false);
  const cityDropdownRef = useRef(null);
  const pincodeDropdownRef = useRef(null);

  const [filters, setFilters] = useState({
    city: "",
    category: "",
    shopName: "",
    pincode: "",
    minEmployees: "",
    maxEmployees: "",
    minEarning: "",
    maxEarning: "",
    maxEmployee: "",
    mobile: "",
  });
  const limit = 30;

  const fetchVendors = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        console.error("No authentication token found");
        toast.error("Authentication token missing. Please log in.");
        return [];
      }
      const res = await axios.get(
        "/api/v1/freelancer/getAllfreelancer",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = res.data;
      if (data.success && Array.isArray(data.data)) {
        const validVendors = data.data
          .filter((vendor) => {
            if (!vendor._id || vendor.isDeleted) {
              console.warn("Invalid or deleted vendor:", vendor);
              return false;
            }
            return true;
          })
          .map((vendor) => ({
            ...vendor,
            registeredAs: vendor.registeredAs || "N/A",
            firstName: vendor.firstName || "",
            lastName: vendor.lastName || "",
            mobile: vendor.mobile || "",
            shopName: vendor.shopName || "",
            city: vendor.city || "",
            category: vendor.category || "",
            pincode: vendor.pincode || "",
            createdAt: vendor.createdAt || new Date().toISOString(),
            employees: vendor.employees || [],
            totalEmployee: vendor.totalEmployee || 0,
            vendorID: vendor.vendorID || "N/A",
            address: vendor.address || "N/A",
            email: vendor.email || "N/A",
            Emergencymobile: vendor.Emergencymobile || "N/A",
            DOB: vendor.DOB || "N/A",
            totalTask: vendor.totalTask || 0,
            isBlocked: vendor.isBlocked || false,
            employeeNames: vendor.employeeNames || [],
            area: vendor.area || "N/A",
          }));
        return validVendors;
      } else {
        toast.error("Failed to load vendors.");
        return [];
      }
    } catch (error) {
      console.error("Failed to fetch vendors:", error);
      toast.error("Error fetching vendors: " + error.message);
      return [];
    }
  };

  const fetchCities = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        console.error("No authentication token found");
        toast.error("Authentication token missing. Please log in.");
        return [];
      }
      const res = await fetch("/api/v1/city/getCity", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      return data.success && Array.isArray(data.data) ? data.data : [];
    } catch (error) {
      console.error("Error fetching cities:", error);
      return [];
    }
  };

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        console.error("No authentication token found");
        toast.error("Authentication token missing. Please log in.");
        return [];
      }
      const res = await fetch(
        "/api/v1/category/getCategory",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data.map((cat) => ({
          _id: cat._id || "",
          name: cat.name || cat.categoryName || cat.title || "Unnamed",
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching categories:", error);
      return [];
    }
  };

  // Fetch completed tasks for a single vendor (keeps API call logic centralized)
  const fetchCompletedTasksForVendor = async (vendorId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        console.error(`No authentication token found for vendor ${vendorId}`);
        toast.error("Authentication token missing. Please log in.");
        return {
          tasks: [],
          completedTasksCount: 0,
          completedTasksTotalEarning: 0,
        };
      }
      const response = await axios.post(
        "/api/v1/bookservice/completedTasklist",
        {
          shopID: vendorId, // 🔥 changed from vendorId → shopID
        }
      );

      const res = await fetch(
        "/api/v1/bookservice/completedTasklist",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ shopID: vendorId }),
        }
      );

      if (res.status === 404) {
        console.warn(`404: Task endpoint not found for vendor ${vendorId}`);
        return {
          tasks: [],
          completedTasksCount: 0,
          completedTasksTotalEarning: 0,
        };
      }

      if (!res.ok) {
        throw new Error(`HTTP error! Status: ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
        return {
          tasks: Array.isArray(data.data) ? data.data : [],
          completedTasksCount: data.totalCompletedTasks || 0,
          completedTasksTotalEarning: data.completedEarnings || 0,
        };
      }

      console.warn(`No task data returned for vendor ${vendorId}`);
      return {
        tasks: [],
        completedTasksCount: 0,
        completedTasksTotalEarning: 0,
      };
    } catch (error) {
      console.error(`Task fetch failed for vendor ${vendorId}:`, error);
      return {
        tasks: [],
        completedTasksCount: 0,
        completedTasksTotalEarning: 0,
      };
    }
  };

  // A small promise pool to limit concurrent requests and avoid ERR_INSUFFICIENT_RESOURCES
  const promisePool = async (items, worker, limit = 5) => {
    const results = [];
    const executing = [];
    for (const item of items) {
      const p = Promise.resolve().then(() => worker(item));
      results.push(p);
      executing.push(p);
      const clean = () => executing.splice(executing.indexOf(p), 1);
      p.then(clean).catch(clean);
      if (executing.length >= limit) {
        // Wait for one of the running promises to settle before adding more
        await Promise.race(executing);
      }
    }
    return Promise.all(results);
  };

  const blockVendorAPI = async (vendorId, blockStatus) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        console.error("No authentication token found");
        toast.error("Authentication token missing. Please log in.");
        return { success: false, message: "Authentication token missing" };
      }
      const res = await fetch(
        `/api/v1/freelancer/block/${vendorId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ block: blockStatus }),
        }
      );
      const data = await res.json();
      return { success: res.ok, message: data.message || "Request failed" };
    } catch (error) {
      console.error("Error processing vendor block:", error);
      return { success: false, message: error.message };
    }
  };

  const deleteVendorAPI = async (vendorId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        console.error("No authentication token found");
        toast.error("Authentication token missing. Please log in.");
        return { success: false, message: "Authentication token missing" };
      }
      const res = await axios.delete(
        `/api/v1/freelancer/vendor/${vendorId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return {
        success: res.data.success,
        message: res.data.message || "Vendor deleted successfully",
      };
    } catch (error) {
      console.error("Error deleting vendor:", error);
      return {
        success: false,
        message: error.response?.data?.message || "Failed to delete vendor",
      };
    }
  };

  const fetchAllData = async () => {
    try {
      const [vendorList, cityList, categoryList] = await Promise.all([
        fetchVendors().catch((err) => {
          console.error("fetchVendors failed:", err);
          return [];
        }),
        fetchCities().catch((err) => {
          console.error("fetchCities failed:", err);
          return [];
        }),
        fetchCategories().catch((err) => {
          console.error("fetchCategories failed:", err);
          return [];
        }),
      ]);

      const sortedVendors = vendorList.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );

      setVendors(sortedVendors);
      setFilteredVendors(sortedVendors);

      setCities(cityList);
      setCategories(categoryList);

      const uniquePincodes = [
        ...new Set(
          sortedVendors.map((v) => (v.pincode || "").toString()).filter(Boolean)
        ),
      ];

      setPincodes(uniquePincodes);
      setFilteredPincodes(uniquePincodes);

      // Use promise pool to limit concurrent fetches per vendor
      const tasksResults = await promisePool(
        sortedVendors,
        async (vendor) => {
          const { tasks, completedTasksCount, completedTasksTotalEarning } =
            await fetchCompletedTasksForVendor(vendor._id);
          // Update vendor tasks info as results arrive
          setVendorTasksInfo((prev) => ({
            ...prev,
            [vendor._id]: { completedTasksCount, completedTasksTotalEarning },
          }));
          return Array.isArray(tasks)
            ? tasks.map((task) => ({ ...task, shopID: { _id: vendor._id } }))
            : [];
        },
        5 // concurrency; lower to 2-3 if you still see resource errors
      );

      const allTasks = tasksResults.flat();
      setCompletedTasks(allTasks);
    } catch (error) {
      console.error("Error in fetchAllData:", error);
      toast.error("Error fetching data: " + error.message);
    }
  };

  const getCityNameById = (cityId) => {
    if (!cityId) return "N/A";
    const city = cities.find((c) => c._id === cityId);
    return city ? city.cityName : cityId || "N/A";
  };

  const getCategoryName = (categoryValue) => {
    if (!categoryValue) return "N/A";
    if (Array.isArray(categoryValue)) {
      return (
        categoryValue
          .map((catId) => {
            const cat = categories.find((c) => c._id === catId || c.name === catId);
            return cat ? cat.name : catId;
          })
          .join(", ") || "N/A"
      );
    }
    const cat = categories.find(
      (c) => c._id === categoryValue || c.name === categoryValue
    );
    return cat ? cat.name : categoryValue || "N/A";
  };

  useEffect(() => {
    fetchAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(event.target)) {
        setIsCityOpen(false);
      }
      if (pincodeDropdownRef.current && !pincodeDropdownRef.current.contains(event.target)) {
        setIsPincodeOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchPincode.trim() === "") {
      setFilteredPincodes(pincodes);
    } else {
      const lowerSearch = searchPincode.toLowerCase();
      const filtered = pincodes.filter((p) =>
        p.toString().toLowerCase().includes(lowerSearch)
      );
      setFilteredPincodes(filtered);
    }
  }, [searchPincode, pincodes]);

  const filteredCities = cities.filter((city) =>
    city?.cityName?.toLowerCase().includes(searchCity.toLowerCase())
  );

  // aggregated maps from completedTasks array (fallback)
  const vendorEarningsMap = completedTasks.reduce((acc, task) => {
    const id = task.shopID?._id;
    const price = Number(task.price) || 0;
    if (id) acc[id] = (acc[id] || 0) + price;
    return acc;
  }, {});

  const vendorTaskCountMap = completedTasks.reduce((acc, task) => {
    const id = task.shopID?._id;
    if (id) acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});

  const applyFilters = () => {
    if (!vendors || !Array.isArray(vendors)) {
      console.warn("Vendors array is not initialized or not an array:", vendors);
      setFilteredVendors([]);
      return;
    }

    const term = (filters.shopName || "").toLowerCase();
    const mobileTerm = (filters.mobile || "").toLowerCase();
    const result = vendors.filter((v, index) => {
      if (!v || !v._id) {
        console.warn(`Invalid vendor at index ${index}:`, v);
        return false;
      }

      const firstName = (v.firstName || "").toLowerCase();
      const lastName = (v.lastName || "").toLowerCase();
      const mobile = (v.mobile || "").toLowerCase();
      const shopName = (v.shopName || "").toLowerCase();
      const registeredAs = (v.registeredAs || "").toLowerCase();

      const nameMatch =
        firstName.includes(term) ||
        lastName.includes(term) ||
        mobile.includes(term) ||
        shopName.includes(term) ||
        registeredAs.includes(term);

      const mobileMatch = !filters.mobile || mobile.includes(mobileTerm);

      const cityMatch =
        !filters.city ||
        (Array.isArray(v.city)
          ? v.city.some((cityId) => getCityNameById(cityId) === filters.city)
          : getCityNameById(v.city) === filters.city);

      const categoryMatch =
        !filters.category ||
        (Array.isArray(v.category)
          ? v.category.some((catId) => getCategoryName(catId) === filters.category)
          : getCategoryName(v.category) === filters.category);

      const pincodeMatch =
        !filters.pincode || String(v.pincode || "").includes(filters.pincode);

      const earnings =
        Number(vendorTasksInfo[v._id]?.completedTasksTotalEarning) ||
        vendorEarningsMap[v._id] ||
        0;

      const tasks =
        Number(vendorTasksInfo[v._id]?.completedTasksCount) ||
        vendorTaskCountMap[v._id] ||
        0;

      const employees = v.employees?.length || Number(v.totalEmployee) || 0;

      const minEmployees =
        filters.minEmployees === "" ? null : Number(filters.minEmployees);
      const maxEmployees =
        filters.maxEmployees === "" ? null : Number(filters.maxEmployees);
      const minEarning =
        filters.minEarning === "" ? null : Number(filters.minEarning);
      const maxEarning =
        filters.maxEarning === "" ? null : Number(filters.maxEarning);
      const exactEmployee =
        filters.maxEmployee === "" ? null : Number(filters.maxEmployee);

      const created = v.createdAt ? new Date(v.createdAt) : new Date();

      const matchesDate = (() => {
        if (fromDate && toDate) {
          const from = new Date(fromDate);
          const to = new Date(toDate);
          to.setHours(23, 59, 59, 999);
          return created >= from && created <= to;
        }
        if (fromDate) return created >= new Date(fromDate);
        if (toDate) {
          const to = new Date(toDate);
          to.setHours(23, 59, 59, 999);
          return created <= to;
        }
        return true;
      })();

      const employeesMatch = (() => {
        if (exactEmployee !== null) {
          return employees === exactEmployee;
        }
        if (minEmployees !== null && maxEmployees !== null) {
          return employees >= minEmployees && employees <= maxEmployees;
        }
        if (minEmployees !== null) {
          return employees >= minEmployees;
        }
        if (maxEmployees !== null) {
          return employees <= maxEmployees;
        }
        return true;
      })();

      return (
        nameMatch &&
        mobileMatch &&
        cityMatch &&
        categoryMatch &&
        pincodeMatch &&
        employeesMatch &&
        (minEarning === null || earnings >= minEarning) &&
        (maxEarning === null || earnings <= maxEarning) &&
        matchesDate
      );
    });

    setFilteredVendors(result);
    setPage(1);
  };

  useEffect(() => {
    applyFilters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, vendors, completedTasks, vendorTasksInfo, fromDate, toDate]);

  const totalPages = Math.ceil(filteredVendors.length / limit);
  const currentVendors = filteredVendors.slice(
    (page - 1) * limit,
    page * limit
  );

  const handlePrev = () => setPage((p) => Math.max(p - 1, 1));
  const handleNext = () => setPage((p) => Math.min(p + 1, totalPages));

  const handleDelete = async (vendorId) => {
    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: "Do you really want to delete this vendor? This will hide vendor and related data (soft delete).",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#aaa",
      confirmButtonText: "Yes, delete!",
    });

    if (confirmResult.isConfirmed) {
      const result = await deleteVendorAPI(vendorId);
      if (result.success) {
        setVendors((prev) => prev.filter((v) => v._id !== vendorId));
        setFilteredVendors((prev) => prev.filter((v) => v._id !== vendorId));
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: [215.9, 355.6],
    });

    doc.setFontSize(14);
    doc.text("Vendor List", 14, 15);

    const tableColumn = [
      "#",
      "Vendor ID",
      "Name",
      "Shop Name",
      "Mobile",
      "City",
      "Categories",
      "Pincode",
      "Created At",
      "Total Earnings",
      "Completed Tasks",
      "Total Employees",
      "Registered As",
      "Status",
    ];

    const tableRows = filteredVendors.map((v, i) => [
      i + 1,
      v._id || "N/A",
      `${v.firstName || ""} ${v.lastName || ""}`.trim() || "N/A",
      v.shopName || "N/A",
      v.mobile || "N/A",
      Array.isArray(v.city) ? v.city.map(getCityNameById).join(", ") : getCityNameById(v.city),
      Array.isArray(v.category) ? v.category.map(getCategoryName).join(", ") : getCategoryName(v.category),
      v.pincode || "N/A",
      v.createdAt ? new Date(v.createdAt).toLocaleString() : "N/A",
      `₹${Number(vendorTasksInfo[v._id]?.completedTasksTotalEarning) || vendorEarningsMap[v._id] || 0}`,
      Number(vendorTasksInfo[v._id]?.completedTasksCount) || vendorTaskCountMap[v._id] || 0,
      v.employees?.length || Number(v.totalEmployee) || 0,
      v.registeredAs || "N/A",
      v.isBlocked ? "Blocked" : "Active",
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 20,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [40, 116, 166], textColor: [255, 255, 255] },
      didDrawPage: () => {
        const pageCount = doc.internal.getNumberOfPages();
        doc.text(
          `Page ${doc.internal.getCurrentPageInfo().pageNumber} of ${pageCount}`,
          doc.internal.pageSize.getWidth() - 40,
          doc.internal.pageSize.getHeight() - 10
        );
      },
    });

    doc.save("vendors.pdf");
  };

  const handleBlockVendor = async (vendorId) => {
    const vendor = vendors.find((v) => v._id === vendorId);
    if (!vendor) {
      toast.error("Vendor not found.");
      return;
    }
    const isBlocked = vendor.isBlocked;
    const actionText = isBlocked ? "unblock" : "block";

    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: `Do you really want to ${actionText} this vendor?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: isBlocked ? "#98fb98" : "#d33",
      cancelButtonColor: "#aaa",
      confirmButtonText: `Yes, ${actionText}!`,
    });

    if (confirmResult.isConfirmed) {
      const result = await blockVendorAPI(vendorId, !isBlocked);
      if (result.success) {
        setVendors((prev) =>
          prev.map((v) => (v._id === vendorId ? { ...v, isBlocked: !isBlocked } : v))
        );
        setFilteredVendors((prev) =>
          prev.map((v) => (v._id === vendorId ? { ...v, isBlocked: !isBlocked } : v))
        );
        toast.success(`Vendor ${actionText}ed successfully!`);
      } else {
        toast.error(result.message);
      }
    }
  };

  const toggleDetails = (id) =>
    setShowDetails((prev) => ({ ...prev, [id]: !prev[id] }));

  const onCityChange = (cityId) => {
    const city = cities.find((c) => c._id === cityId);
    setSelectedCity(city ? city.cityName : "");
    setFilters((prev) => ({ ...prev, city: city ? city.cityName : "" }));
    setIsCityOpen(false);
    setSearchCity("");
  };

  const onPincodeChange = (pincode) => {
    setFilters((prev) => ({ ...prev, pincode: pincode === "All" ? "" : pincode }));
    setIsPincodeOpen(false);
    setSearchPincode("");
  };

  return (
    <div className="vendor-container relative flex flex-col min-w-0 break-words bg-white w-full mb-6 shadow-lg rounded">
      <ToastContainer />
      <div className="vendor-header px-4 py-3 border-b">
        <h2 className="font-semibold text-base text-blueGray-700 mb-2">
          Vendors{" "}
          <span className="ml-2 text-sm text-blueGray">(Total Vendor: {filteredVendors.length})</span>
          <button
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
            onClick={exportToPDF}
          >
            Download
          </button>
        </h2>

        <style>{`
          .custom-scroll::-webkit-scrollbar { width: 8px; }
          .custom-scroll::-webkit-scrollbar-track { background: #f1f1f1; border-radius: 4px; }
          .custom-scroll::-webkit-scrollbar-thumb { background: #888; border-radius: 4px; }
          .custom-scroll::-webkit-scrollbar-thumb:hover { background: #555; }
          .custom-scroll { scroll-behavior: smooth; }
        `}</style>

        <div className="flex flex-wrap gap-4 mb-4">
          <div className="relative w-1/5" ref={cityDropdownRef}>
            <label style={{ width: "200px" }} className="block mb-1 text-sm font-medium text-gray-700">City</label>
            <div
              className="px-4 py-1 border border-blueGray-200 rounded cursor-pointer text-sm"
              onClick={() => {
                setIsCityOpen((prev) => !prev);
                setIsPincodeOpen(false);
              }}
            >
              {selectedCity || "Select City"}
            </div>

            {isCityOpen && (
              <div className="absolute z-10 bg-white border border-blueGray-200 mt-1 w-full rounded shadow-lg" style={{ maxHeight: "400px", overflowY: "auto", scrollbarWidth: "thin", width: "200px" }}>
                <input type="text" placeholder="Search city..." value={searchCity} onChange={(e) => setSearchCity(e.target.value)} className="w-full px-3 py-2 border-b border-blueGray-200 focus:outline-none text-sm" />
                <ul>
                  <li className="px-3 py-2 hover:bg-blue-100 cursor-pointer font-semibold" onClick={() => onCityChange("")}>All Cities</li>
                  {filteredCities.length > 0 ? filteredCities.map((city) => (
                    <li key={city._id} className="px-3 py-2 hover:bg-blue-100 cursor-pointer" onClick={() => onCityChange(city._id)}>
                      {city.cityName}
                    </li>
                  )) : <li className="px-3 py-2 text-gray-500">No cities found</li>}
                </ul>
              </div>
            )}
          </div>

          <div className="relative w-1/5">
            <label>Category</label>
            <select value={filters.category} onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))} className="w-full px-3 py-1 h-6 border border-blueGray-200 rounded focus:outline-none focus:ring custom-scroll">
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category._id} value={category.name}>{category.name}</option>
              ))}
            </select>
          </div>

          <div className="relative w-1/5" ref={pincodeDropdownRef}>
            <label>Pincode</label>
            <div className="px-3 py-1 border border-blueGray-200 rounded cursor-pointer" onClick={() => { setIsPincodeOpen((prev) => !prev); setIsCityOpen(false); }}>
              {filters.pincode || "Select Pincode"}
            </div>

            {isPincodeOpen && (
              <div className="absolute z-10 bg-white border border-blueGray-200 mt-1 w-full rounded shadow-lg" style={{ maxHeight: "300px", overflowY: "auto", scrollBehavior: "smooth" }}>
                <input type="text" placeholder="Search pincode..." value={searchPincode} onChange={(e) => setSearchPincode(e.target.value)} className="w-full px-3 py-2 border-b border-blueGray-200 focus:outline-none" />
                <ul>
                  <li className="px-3 py-2 hover:bg-blue-100 cursor-pointer" onClick={() => onPincodeChange("All")}>All Pincodes</li>
                  {filteredPincodes.length > 0 ? filteredPincodes.map((pincode, index) => (
                    <li key={index} className="px-3 py-2 hover:bg-blue-100 cursor-pointer" onClick={() => onPincodeChange(pincode)}>{pincode}</li>
                  )) : <li className="px-3 py-2 text-gray-500">No pincodes found</li>}
                </ul>
              </div>
            )}
          </div>

          <div className="w-1/5">
            <label>Shopname</label>
            <input type="text" value={filters.shopName || ""} onChange={(e) => setFilters((prev) => ({ ...prev, shopName: e.target.value }))} placeholder="Search Shop Name or Registered As" className="w-full px-3 py-1 border border-blueGray-200 rounded focus:outline-none focus:ring" />
          </div>

          <div className="w-1/5">
            <label>Mobile</label>
            <input type="text" value={filters.mobile || ""} onChange={(e) => setFilters((prev) => ({ ...prev, mobile: e.target.value }))} placeholder="Search Mobile Number" className="w-full px-3 py-1 border border-blueGray-200 rounded focus:outline-none focus:ring" />
          </div>

          <div className="w-1/5">
            <label>Total Employee</label>
            <input type="number" placeholder="Enter exact number of employees" value={filters.maxEmployee} onChange={(e) => setFilters((prev) => ({ ...prev, maxEmployee: e.target.value }))} className="w-full px-3 py-1 border border-blueGray-200 rounded focus-outline-none" />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 mb-3">
          <div>
            <label>Min Employees</label>
            <input style={{ width: "110px" }} type="number" placeholder="Min Num" min="0" value={filters.minEmployees} onChange={(e) => setFilters((prev) => ({ ...prev, minEmployees: e.target.value }))} className="px-3 py-2 border border-blueGray-200 rounded focus-outline-none" />
          </div>
          <div>
            <label>Max Employees</label>
            <input style={{ width: "110px" }} type="number" placeholder="Max Num" min="0" value={filters.maxEmployees} onChange={(e) => setFilters((prev) => ({ ...prev, maxEmployees: e.target.value }))} className="w-full px-3 py-2 border border-blueGray-200 rounded focus-outline-none" />
          </div>
          <div>
            <label>Min Earning</label>
            <input style={{ width: "110px" }} type="number" placeholder="Min Earn" min="0" value={filters.minEarning} onChange={(e) => setFilters((prev) => ({ ...prev, minEarning: e.target.value }))} className="w-full px-3 py-2 border border-blueGray-200 rounded focus-outline-none" />
          </div>
          <div>
            <label>Max Earning</label>
            <input style={{ width: "110px" }} type="number" placeholder="Max Earn" min="0" value={filters.maxEarning} onChange={(e) => setFilters((prev) => ({ ...prev, maxEarning: e.target.value }))} className="w-full px-3 py-2 border border-blueGray-200 rounded focus-outline-none" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1">From</label>
            <input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} className="w-40 border rounded-md px-2 py-1 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1">To</label>
            <input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} className="w-40 border rounded-md px-2 py-1 text-sm" />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full bg-transparent border-collapse">
          <thead>
            <tr>
              {[
                "#",
                "Vendor ID",
                "Name",
                "Shop Name",
                "Mobile",
                "Registered As",
                "Completed Tasks",
                "Total Earnings",
                "Actions",
              ].map((head, i) => (
                <th key={i} className="px-6 py-3 bg-blueGray-50 text-blueGray-500 border border-solid border-blueGray-100 text-xs uppercase font-semibold text-left">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentVendors.length === 0 && (
              <tr>
                <td colSpan="9" className="text-center py-4 text-sm text-gray-500">No vendors found.</td>
              </tr>
            )}
            {currentVendors.map((vendor, index) => {
              const id = vendor._id || `${index}-${vendor.mobile || "unknown"}`;
              // Display values: prefer vendorTasksInfo then fall back to aggregated maps
              const displayedTasks =
                Number(vendorTasksInfo[vendor._id]?.completedTasksCount) ||
                vendorTaskCountMap[vendor._id] ||
                0;
              const displayedEarnings =
                Number(vendorTasksInfo[vendor._id]?.completedTasksTotalEarning) ||
                vendorEarningsMap[vendor._id] ||
                0;

              return (
                <React.Fragment key={id}>
                  <tr>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">{(page - 1) * limit + index + 1}</td>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">{vendor.vendorID || "N/A"}</td>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">{`${vendor.firstName || ""} ${vendor.lastName || ""}`.trim() || "N/A"}</td>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">{vendor.shopName || "N/A"}</td>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">{vendor.mobile || "N/A"}</td>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">{vendor.registeredAs || "N/A"}</td>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">{displayedTasks}</td>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">₹{displayedEarnings}</td>
                    <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                      <button onClick={() => toggleDetails(id)} style={{ backgroundColor: "#0884c4" }} className="text-white px-3 py-1 rounded hover:bg-blue-700 transition duration-150">
                        {showDetails[id] ? "Hide Details" : "View Details"}
                      </button>
                      <button onClick={() => handleBlockVendor(vendor._id)} style={{ color: "white", fontWeight: "bold", marginLeft: "0.5rem", padding: "0.25rem 0.75rem", borderRadius: "0.25rem", transition: "all 0.15s ease", backgroundColor: vendor.isBlocked ? "#2f855a" : "#ef4444" }} className={vendor.isBlocked ? "hover:bg-green-600" : "hover:bg-red-600"}>
                        {vendor.isBlocked ? "Unblock" : "Block"}
                      </button>
                      <button onClick={() => handleDelete(vendor._id)} style={{ backgroundColor: "#ef4444", color: "white", fontWeight: "bold", marginLeft: "0.5rem", padding: "0.25rem 0.75rem", borderRadius: "0.25rem", transition: "all 0.15s ease" }} className="hover:bg-red-600">
                        Delete
                      </button>
                    </td>
                  </tr>

                  {showDetails[id] && (
                    <tr>
                      <td colSpan="9" className="bg-gray-100 px-6 py-4 text-xs">
                        <p><strong>City/Village:</strong>{" "}{Array.isArray(vendor.city) ? vendor.city.map(getCityNameById).join(", ") : getCityNameById(vendor.city)}</p>
                        <p><strong>State:</strong> {vendor.area || "N/A"}</p>
                        <p><strong>Category:</strong>{" "}{Array.isArray(vendor.category) ? vendor.category.map(getCategoryName).join(", ") : getCategoryName(vendor.category)}</p>
                        <p><strong>Address:</strong> {vendor.address || "N/A"}</p>
                        <p><strong>Pincode:</strong> {vendor.pincode || "N/A"}</p>
                        <p><strong>Email:</strong> {vendor.email || "N/A"}</p>
                        <p><strong>Emergency No:</strong>{" "}{vendor.Emergencymobile || "N/A"}</p>
                        <p><strong>DOB:</strong> {vendor.DOB || "N/A"}</p>
                        <p><strong>Register As:</strong>{" "}{vendor.registeredAs || "N/A"}</p>
                        <p><strong>Total Tasks:</strong> {vendor.totalTask || 0}</p>
                        <p><strong>Completed Tasks:</strong>{" "}{displayedTasks}</p>
                        <p><strong>Total Earnings:</strong> ₹{displayedEarnings}</p>
                        <p><strong>Created At:</strong>{" "}{vendor.createdAt ? new Date(vendor.createdAt).toLocaleString() : "N/A"}</p>
                        <p><strong>Status:</strong>{" "}{vendor.isBlocked ? "Blocked" : "Active"}</p>
                        <p><strong>Total Employees:</strong>{" "}{vendor.employees?.length || vendor.totalEmployee || 0}</p>

                        <div className="max-h-[96px] overflow-y-auto border border-blueGray-200 rounded">
                          <table className="min-w-full text-sm">
                            <thead className="sticky top-0 bg-blueGray-100 text-left">
                              <tr>
                                <th className="px-4 py-2 border-b border-blueGray-200">Employee No.</th>
                                <th className="px-4 py-2 border-b border-blueGray-200">Employee Name</th>
                              </tr>
                            </thead>
                            <tbody>
                              {Array.isArray(vendor.employeeNames) && vendor.employeeNames.length > 0 ? (
                                vendor.employeeNames.map((name, idx) => (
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

                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between items-center p-4">
        <button onClick={handlePrev} disabled={page === 1} className="px-4 py-2 bg-blueGray-200 rounded disabled:opacity-50">Prev</button>
        <span>Page {page} of {totalPages}</span>
        <button onClick={handleNext} disabled={page === totalPages} className="px-4 py-2 bg-blueGray-200 rounded disabled:opacity-50">Next</button>
      </div>
    </div>
  );
};

export default Vendors;