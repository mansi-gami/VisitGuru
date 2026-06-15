/* eslint-disable no-undef */
import React, { useEffect, useState, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { debounce } from "lodash";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

function useDebouncedFetch(fetchFn, dependencies, delay = 300) {
  const debouncedFetch = useMemo(
    () => debounce(fetchFn, delay),
    [fetchFn, delay]
  );

  useEffect(() => {
    debouncedFetch();
    return () => debouncedFetch.cancel();
  }, dependencies);
}

function GetEmployee() {
  const [employee, setEmployee] = useState([]);
  const [employeeCount, setEmployeeCount] = useState("Loading...");
  const [showDetails, setShowDetails] = useState({});
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [taskFilterMin, setTaskFilterMin] = useState("");
  const [taskFilterMax, setTaskFilterMax] = useState("");
  const [earningFilterMin, setEarningFilterMin] = useState("");
  const [earningFilterMax, setEarningFilterMax] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [categories, setCategories] = useState([]);
  const [selectedShop, setSelectedShop] = useState("");
  const [shops, setShops] = useState([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [filteredShops, setFilteredShops] = useState(shops);
  const limit = 50; // Set to 50 records per page

  // Fetch employees with pagination, filters, and exclude suspended status
  const fetchEmployeeData = () => {
    setLoading(true);
    setError(null);

    const queryParams = new URLSearchParams({
      page,
      limit,
      status: "Active", // Exclude suspended employees
      ...(searchTerm && { search: searchTerm }),
      ...(taskFilterMin && { minTasks: taskFilterMin }),
      ...(taskFilterMax && { maxTasks: taskFilterMax }),
      ...(earningFilterMin && { minEarning: earningFilterMin }),
      ...(earningFilterMax && { maxEarning: earningFilterMax }),
      ...(selectedCategory && { category: selectedCategory }),
      ...(selectedShop && { shopName: selectedShop }),
      ...(fromDate && { fromDate }),
      ...(toDate && { toDate }),
      sortBy: "createdAt",
      order: "desc",
      _t: Date.now(), // Cache-busting parameter
    });

    fetch(`/api/v1/employee/getEmp?${queryParams}`)
      .then((response) => {
        console.log("Employee fetch response:", response); // Debug log
        if (response.status === 404) {
          throw new Error("Employee endpoint not found (404)");
        }
        if (!response.ok) {
          throw new Error(`Network response was not ok: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        console.log("Employee fetch data:", data); // Debug log
        if (data.success && Array.isArray(data.data)) {
          const mappedEmployees = data.data.map((emp) => ({
            ...emp,
            totalTasks: emp.totalCompletedTasks ?? 0,
            totalEarning: emp.totalCompletedEarning ?? 0,
            totalAssignedTasks: emp.totalAssignedTasks ?? 0,
          }));
          setEmployee(mappedEmployees);
          setTotalPages(Math.ceil(data.total / limit) || 1);
          const uniqueShops = [
            ...new Set(data.data.map((emp) => emp.shopName).filter(Boolean)),
          ].map((name, index) => ({
            _id: index.toString(),
            name,
          }));
          setShops(uniqueShops);
        } else {
          setError("Failed to load employees");
          toast.error("Failed to load employees");
          setEmployee([]);
          setTotalPages(1);
          setShops([]);
          setSearchTerm("");
          setTaskFilterMin("");
          setTaskFilterMax("");
          setEarningFilterMin("");
          setEarningFilterMax("");
          setSelectedCategory("");
          setSelectedShop("");
          setFromDate("");
          setToDate("");
        }
      })
      .catch((error) => {
        console.error("Error fetching employees:", error);
        toast.error(`Error fetching employees: ${error.message}`);
        setError(`Error fetching employees: ${error.message}`);
        setEmployee([]);
        setTotalPages(1);
        setShops([]);
        setSearchTerm("");
        setTaskFilterMin("");
        setTaskFilterMax("");
        setEarningFilterMin("");
        setEarningFilterMax("");
        setSelectedCategory("");
        setSelectedShop("");
        setFromDate("");
        setToDate("");
      })
      .finally(() => setLoading(false));
  };

  // Fetch categories
  const fetchCategoryData = () => {
    fetch("/api/v1/category/getCategory")
      .then((res) => {
        console.log("Category fetch response:", res); // Debug log
        if (res.status === 404) {
          throw new Error("Category endpoint not found (404)");
        }
        if (!res.ok) {
          throw new Error("Failed to fetch categories");
        }
        return res.json();
      })
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          const normalized = data.data.map((cat) => ({
            _id: cat._id,
            name: cat.name || cat.categoryName || cat.title || "Unnamed",
          }));
          setCategories(normalized);
        } else {
          toast.error("Failed to load categories");
        }
      })
      .catch((err) => {
        console.error("Error fetching categories:", err);
        toast.error(`Error fetching categories: ${err.message}`);
      });
  };

  // Debounce fetch for all filter changes
  useDebouncedFetch(fetchEmployeeData, [
    page,
    searchTerm,
    taskFilterMin,
    taskFilterMax,
    earningFilterMin,
    earningFilterMax,
    selectedCategory,
    selectedShop,
    fromDate,
    toDate,
  ]);

  useEffect(() => {
    const results = shops.filter((shop) =>
      shop.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredShops(results);
  }, [searchTerm, shops]);

  // Fetch categories on component mount
  useEffect(() => {
    fetchCategoryData();
  }, []);

  // Client-side filtering for search, category, shop, tasks, earnings, and status
  const filteredEmployees = useMemo(() => {
    let result = employee;

    // Exclude suspended employees
    result = result.filter((emp) => emp.status !== "Suspended");

    // Apply category filter
    if (selectedCategory) {
      result = result.filter((emp) => {
        if (Array.isArray(emp.category)) {
          return emp.category.includes(selectedCategory);
        }
        return emp.category === selectedCategory;
      });
    }

    // Apply shop name filter
    if (selectedShop) {
      result = result.filter(
        (emp) => emp.shopName?.toLowerCase() === selectedShop.toLowerCase()
      );
    }

    // Apply task range filter
    if (taskFilterMin || taskFilterMax) {
      const min = taskFilterMin ? parseInt(taskFilterMin, 10) : 0;
      const max = taskFilterMax ? parseInt(taskFilterMax, 10) : Infinity;
      if (min < 0 || max < 0) {
        toast.error("Task values cannot be negative");
        return result;
      }
      if (taskFilterMin && taskFilterMax && min > max) {
        toast.error("Min Tasks cannot be greater than Max Tasks");
        return result;
      }
      result = result.filter((emp) => {
        const tasks = emp.totalAssignedTasks ?? 0;
        return tasks >= min && tasks <= max;
      });
    }

    // Apply earning range filter
    if (earningFilterMin || earningFilterMax) {
      const min = earningFilterMin ? parseFloat(earningFilterMin) : 0;
      const max = earningFilterMax ? parseFloat(earningFilterMax) : Infinity;
      if (min < 0 || max < 0) {
        toast.error("Earning values cannot be negative");
        return result;
      }
      if (earningFilterMin && earningFilterMax && min > max) {
        toast.error("Min Earning cannot be greater than Max Earning");
        return result;
      }
      result = result.filter((emp) => {
        const earning = emp.totalEarning ?? 0;
        return earning >= min && earning <= max;
      });
    }

    // Apply search filter
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter((emp) => {
        return (
          (emp.firstName?.toLowerCase().includes(lowerSearch) || false) ||
          (emp.lastName?.toLowerCase().includes(lowerSearch) || false) ||
          (emp.mobile?.includes(searchTerm) || false) ||
          (emp.shopName?.toLowerCase().includes(lowerSearch) || false) ||
          (emp.address?.toLowerCase().includes(lowerSearch) || false) ||
          (Array.isArray(emp.category) &&
            emp.category.some((cat) =>
              cat.toLowerCase().includes(lowerSearch)
            )) ||
          (emp.createdAt &&
            new Date(emp.createdAt)
              .toLocaleString()
              .toLowerCase()
              .includes(lowerSearch)) ||
          (emp.totalTasks?.toString().includes(searchTerm) || false) ||
          (emp.totalEarning?.toString().includes(searchTerm) || false) ||
          (emp.totalAssignedTasks?.toString().includes(searchTerm) || false)
        );
      });
    }

    return result;
  }, [
    employee,
    searchTerm,
    selectedCategory,
    selectedShop,
    taskFilterMin,
    taskFilterMax,
    earningFilterMin,
    earningFilterMax,
  ]);

  // Update employee count
  useEffect(() => {
    if (loading) {
      setEmployeeCount("Loading...");
    } else {
      setEmployeeCount(filteredEmployees.length);
    }
  }, [filteredEmployees, loading]);

  const currentEmployees = filteredEmployees;

  const toggleDetails = (id) => {
    setShowDetails((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handlePrev = () => setPage((prev) => Math.max(prev - 1, 1));
  const handleNext = () => setPage((prev) => Math.min(prev + 1, totalPages));

  const handleDelete = async (employeeId) => {
    if (!employeeId) {
      toast.error("No employee ID provided");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this employee?"
    );
    if (!confirmed) {
      toast.info("Deletion cancelled");
      return;
    }

    try {
      const res = await fetch(
        `/api/v1/employee/employee/${employeeId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            // "Authorization": `Bearer ${localStorage.getItem("authToken")}`, // Uncomment if needed
          },
        }
      );

      const result = await res.json();
      console.log("DELETE response:", result); // Debug log
      if (res.ok && result.success) {
        toast.success("Employee deleted successfully!");
        setTimeout(() => fetchEmployeeData(), 500);
        if (currentEmployees.length === 1 && page > 1) {
          handlePrev();
        }
      } else {
        toast.error(result.message || "Failed to delete employee");
      }
    } catch (error) {
      console.error("Error deleting employee:", error);
      toast.error("Server error while deleting employee.");
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    doc.setFontSize(14);
    doc.text("All Employee Records", 14, 15);

    const tableData = currentEmployees.map((emp, index) => [
      (page - 1) * limit + index + 1,
      emp.firstName || "N/A",
      emp.lastName || "N/A",
      emp.mobile || "N/A",
      emp.shopName || "N/A",
      emp.totalAssignedTasks ?? 0,
    ]);

    autoTable(doc, {
      startY: 20,
      head: [
        ["#", "First Name", "Last Name", "Mobile", "Shop Name", "Total Assigned Tasks"],
      ],
      body: tableData,
      styles: { fontSize: 10, cellPadding: 2 },
      headStyles: { fillColor: [8, 132, 196], textColor: [255, 255, 255] },
    });

    doc.save("employee_list.pdf");
  };

  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div className="relative flex flex-col min-w-0 break-words bg-white w-full mb-6 shadow-lg rounded">
      <ToastContainer
        position="top-right"
        autoClose={2000}
        hideProgressBar={false}
      />
      <div className="px-4 py-3 border-b">
        <h3 className="font-semibold text-base text-blueGray-700 mb-2">
          Employees{" "}
          <span className="ml-2 text-sm text-blueGray">
            (Total Employees: {employeeCount})
          </span>
          <button
            onClick={generatePDF}
            style={{
              backgroundColor: "#0884c4",
              float: "right",
              width: "100px",
              height: "35px",
              color: "#fff",
              border: "none",
              borderRadius: "5px",
              cursor: "pointer",
              outline: "none",
              marginTop: "-4px",
            }}
          >
            Download
          </button>
        </h3>

        <input
          type="text"
          placeholder="Search by any field (name, mobile, shop, etc.)…"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(1);
          }}
          className="w-full md:w-1/3 px-3 py-2 border border-blueGray-200 rounded focus:outline-none focus:ring mb-2"
        />

        <div style={{ gap: "15px" }} className="flex flex-wrap gap-4 mb-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Min Tasks</label>
            <input
              style={{ width: "70px" }}
              type="number"
              min="0"
              placeholder="0"
              value={taskFilterMin}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "" || parseInt(value, 10) >= 0) {
                  setTaskFilterMin(value);
                  setPage(1);
                } else {
                  toast.error("Min Tasks cannot be negative");
                }
              }}
              className="w-24 px-2 py-1 border border-blueGray-200 rounded focus:outline-none focus:ring"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Max Tasks</label>
            <input
              style={{ width: "70px" }}
              type="number"
              min="0"
              placeholder="∞"
              value={taskFilterMax}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "" || parseInt(value, 10) >= 0) {
                  setTaskFilterMax(value);
                  setPage(1);
                } else {
                  toast.error("Max Tasks cannot be negative");
                }
              }}
              className="w-24 px-2 py-1 border border-blueGray-200 rounded focus:outline-none focus:ring"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Min Earning
            </label>
            <input
              style={{ width: "70px" }}
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={earningFilterMin}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "" || parseFloat(value) >= 0) {
                  setEarningFilterMin(value);
                  setPage(1);
                } else {
                  toast.error("Min Earning cannot be negative");
                }
              }}
              className="w-28 px-2 py-1 border border-blueGray-200 rounded focus:outline-none focus:ring"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Max Earning
            </label>
            <input
              style={{ width: "70px" }}
              type="number"
              min="0"
              step="0.01"
              placeholder="∞"
              value={earningFilterMax}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "" || parseFloat(value) >= 0) {
                  setEarningFilterMax(value);
                  setPage(1);
                } else {
                  toast.error("Max Earning cannot be negative");
                }
              }}
              className="w-28 px-2 py-1 border border-blueGray-200 rounded focus:outline-none focus:ring"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="w-48 px-2 py-1 border border-blueGray-200 rounded focus:outline-none focus:ring"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Vendor</label>

            Search Vendor
            <input
              type="text"
              placeholder="Search vendor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-2 py-1 mb-1 border border-blueGray-200 rounded focus:outline-none focus:ring"
              style={{ width: "200px" }}
            />

            {/* 🏪 Vendor Select Dropdown (existing style preserved) */}
            <select
              value={selectedShop}
              onChange={(e) => {
                setSelectedShop(e.target.value);
                setPage(1);
              }}
              className="px-2 py-1 border border-blueGray-200 rounded focus:outline-none focus:ring"
              style={{ width: "200px" }}
            >
              <option value="">All Shops</option>
              {filteredShops.map((shop) => (
                <option key={shop._id} value={shop.name}>
                  {shop.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              From
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="w-40 border rounded-md px-2 py-1 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              To
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="w-40 border rounded-md px-2 py-1 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full bg-transparent border-collapse">
          <thead>
            <tr>
              {[
                "#",
                "First Name",
                "Last Name",
                "Mobile",
                "Shop Name",
                "Total Assigned Tasks",
                "Actions",
              ].map((head, i) => (
                <th
                  key={i}
                  className="px-6 py-3 bg-blueGray-50 text-blueGray-500 border border-solid border-blueGray-100 text-xs uppercase font-semibold text-left"
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 50 }).map((_, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                    <Skeleton width={30} />
                  </td>
                  <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                    <Skeleton width={100} />
                  </td>
                  <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                    <Skeleton width={100} />
                  </td>
                  <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                    <Skeleton width={80} />
                  </td>
                  <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                    <Skeleton width={100} />
                  </td>
                  <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                    <Skeleton width={80} />
                  </td>
                  <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                    <Skeleton width={150} />
                  </td>
                </tr>
              ))
              : currentEmployees.map((emp, index) => {
                const deleteId = emp._id || emp.id || emp.empId || emp.mobile || index;
                const id = emp._id || emp.mobile || index;
                return (
                  <React.Fragment key={id}>
                    <tr>
                      <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                        {(page - 1) * limit + index + 1}
                      </td>
                      <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                        {emp.firstName || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                        {emp.lastName || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                        {emp.mobile || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                        {emp.shopName || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-xs border-t border-blueGray-100">
                        {emp.totalAssignedTasks ?? 0}
                      </td>
                      <td className="px-6 py-4 text-xs border-t border-blueGray-100 flex gap-2">
                        <button
                          style={{
                            fontSize: "12px",
                            height: "40px",
                          }}
                          onClick={() => toggleDetails(id)}
                          className="bg-lightBlue-500 text-white font-bold uppercase text-xs px-4 py-2 rounded shadow mr-2"
                        >
                          {showDetails[id] ? "Hide Details" : "View Details"}
                        </button>
                        <button
                          style={{
                            fontSize: "12px",
                            height: "40px",
                            justifyContent: "center",
                          }}
                          onClick={() => handleDelete(deleteId)}
                          className="text-white bg-red-600 hover:bg-red-700 font-bold ml-2 px-3 py-1 rounded"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                    {showDetails[id] && (
                      <tr>
                        <td colSpan="7" className="px-6 pb-4">
                          <div className="bg-white shadow rounded p-4 mt-2 border border-gray-200">
                            <h4 className="font-semibold text-lg mb-2 text-gray-800">
                              {emp.firstName || "N/A"} {emp.lastName || ""}
                            </h4>
                            {emp.mobile && (
                              <p>
                                <strong>Mobile:</strong> {emp.mobile}
                              </p>
                            )}
                            <p>
                              <strong>Address:</strong> {emp.address || "N/A"}
                            </p>
                            <p>
                              <strong>Shop Name:</strong>{" "}
                              {emp.shopName || "N/A"}
                            </p>
                            <p>
                              <strong>Categories:</strong>{" "}
                              {Array.isArray(emp.category) &&
                                emp.category.length > 0
                                ? emp.category.join(", ")
                                : "N/A"}
                            </p>
                            <p>
                              <strong>Created At:</strong>{" "}
                              {emp.createdAt
                                ? new Date(emp.createdAt).toLocaleString()
                                : "N/A"}
                            </p>
                            <p>
                              <strong>Status:</strong> {emp.status || "N/A"}
                            </p>
                            <p>
                              <strong>Total Completed Tasks:</strong>{" "}
                              {emp.totalTasks ?? 0}
                            </p>
                            <p>
                              <strong>Total Earning:</strong> ₹
                              {(emp.totalEarning ?? 0).toFixed(2)}
                            </p>
                            <p>
                              <strong>Total Assigned Tasks:</strong>{" "}
                              {emp.totalAssignedTasks ?? 0}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            {!loading && currentEmployees.length === 0 && (
              <tr>
                <td
                  colSpan="7"
                  className="p-4 text-center text-sm text-blueGray-500"
                >
                  No employees found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between items-center p-4 border-t">
        <button
          disabled={page === 1 || loading}
          onClick={handlePrev}
          className="px-4 py-2 bg-gray-300 text-sm rounded disabled:opacity-50"
        >
          Prev
        </button>
        <span className="text-sm">Page {page} of {totalPages}</span>
        <button
          disabled={page === totalPages || loading}
          onClick={handleNext}
          className="px-4 py-2 bg-gray-300 text-sm rounded disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default GetEmployee;