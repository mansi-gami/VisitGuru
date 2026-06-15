import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import "jspdf-autotable";

function GetRateCard() {
  const [rateCards, setRateCards] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [descriptions, setDescriptions] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedDescription, setSelectedDescription] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newServiceCharge, setNewServiceCharge] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const limit = 150;
  const navigate = useNavigate();

  useEffect(() => {
    fetch("/api/v1/ratecard/findrate")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          console.log("API Response:", data.data); // Debug response
          setRateCards(data.data);
          const extractedVendors = [
            ...new Set(data.data.map((card) => card.shopId?.shopName)),
          ].filter(Boolean);
          setVendors(extractedVendors);
          const extractedCategories = [
            ...new Set(
              data.data
                .map((card) => card.category?.categoryName)
                .filter((name) => name)
            ),
          ];
          setCategories(extractedCategories);
        } else {
          toast.error("Failed to fetch rate cards");
        }
      })
      .catch((err) => {
        console.error("Error fetching rate cards:", err);
        toast.error("Failed to fetch rate cards: " + err.message);
      });
  }, []);

  // Update descriptions when selectedCategory or rateCards change
  useEffect(() => {
    if (selectedCategory) {
      const filteredDescriptions = [
        ...new Set(
          rateCards
            .filter((card) => card.category?.categoryName === selectedCategory)
            .map((card) => card.Description)
            .filter((desc) => desc)
        ),
      ];
      setDescriptions(filteredDescriptions);
      // Reset selected description if it's not in the new list
      if (!filteredDescriptions.includes(selectedDescription)) {
        setSelectedDescription("");
        setSelectedIds([]);
        setNewDescription("");
        setNewServiceCharge("");
      }
    } else {
      const allDescriptions = [
        ...new Set(
          rateCards
            .map((card) => card.Description)
            .filter((desc) => desc)
        ),
      ];
      setDescriptions(allDescriptions);
    }
  }, [selectedCategory, rateCards, selectedDescription]);

  const handleDelete = async (rateCardId) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#11ADA3",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!",
    });
    if (!result.isConfirmed) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        "/api/v1/ratecard/deleteRateCard",
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ _id: rateCardId }),
        }
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Server responded with status ${res.status}: ${text}`);
      }

      const data = await res.json();

      if (data.success) {
        toast.success("Rate card deleted successfully!");
        setRateCards((prev) => prev.filter((r) => r._id !== rateCardId));
        setSelectedIds((prev) => prev.filter((id) => id !== rateCardId));
      } else {
        toast.error(data.message || "Failed to delete rate card.");
      }
    } catch (err) {
      console.error("Error deleting rate card:", err);
      toast.error(`Error: ${err.message}`);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) {
      toast.error("Please select at least one rate card to delete.");
      return;
    }

    const result = await Swal.fire({
      title: "Are you sure?",
      text: `You are about to delete ${selectedIds.length} rate card(s). This action cannot be undone!`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#11ADA3",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete them!",
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("token");
        const deletePromises = selectedIds.map((rateCardId) =>
          fetch("/api/v1/ratecard/deleteRateCard", {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ _id: rateCardId }),
          }).then(async (response) => {
            if (!response.ok) {
              const text = await response.text();
              throw new Error(`Server responded with status ${response.status}: ${text}`);
            }
            return response.json();
          })
        );

        const results = await Promise.all(deletePromises);

        let successCount = 0;
        let errorMessages = [];

        results.forEach((data, index) => {
          if (data.success) {
            successCount++;
            setRateCards((prev) =>
              prev.filter((rateCard) => rateCard._id !== selectedIds[index])
            );
          } else {
            errorMessages.push(
              data.message || `Failed to delete rate card ${selectedIds[index]}.`
            );
          }
        });

        setSelectedIds([]);
        setSelectedDescription("");

        if (successCount === selectedIds.length) {
          toast.success(`${successCount} rate card(s) deleted successfully!`);
        } else if (successCount > 0) {
          toast.success(`${successCount} rate card(s) deleted successfully!`);
          if (errorMessages.length > 0) {
            toast.error(
              `Some rate cards could not be deleted: ${errorMessages.join(", ")}`
            );
          }
        } else {
          toast.error(
            `Failed to delete rate cards: ${errorMessages.join(", ")}`
          );
        }
      } catch (error) {
        console.error("Error deleting selected rate cards:", error);
        toast.error(`Error: ${error.message}`);
      }
    }
  };

  const handleSelectRateCard = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(current.map((rateCard) => rateCard._id));
    } else {
      setSelectedIds([]);
      setSelectedDescription("");
    }
  };

  const handleSelectDescription = (e) => {
    const desc = e.target.value;
    setSelectedDescription(desc);
    if (desc) {
      const matchingRateCards = rateCards.filter(
        (card) => card.Description === desc
      );
      setNewDescription(desc);
      setNewServiceCharge(matchingRateCards[0]?.ServiceCharge || "");
    } else {
      setNewDescription("");
      setNewServiceCharge("");
    }
  };

  const handleBulkUpdate = async () => {
    if (!selectedDescription || (!newDescription && !newServiceCharge)) {
      toast.error("Please select a description and provide at least one input.");
      return;
    }

    const rateCardIds = rateCards
      .filter((card) => card.Description === selectedDescription)
      .map((card) => card._id);

    if (rateCardIds.length === 0) {
      toast.error("No rate cards selected for update.");
      return;
    }

    const result = await Swal.fire({
      title: "Are you sure?",
      text: `You are about to update ${rateCardIds.length} rate card(s) with description "${selectedDescription}".`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#11ADA3",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, update them!",
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          "/api/v1/ratecard/bulkupdate",
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ratecardIds: rateCardIds,
              Description: newDescription || undefined,
              ServiceCharge: newServiceCharge ? parseFloat(newServiceCharge) : undefined,
            }),
          }
        );

        if (!response.ok) {
          const text = await response.text();
          throw new Error(`Server responded with status ${response.status}: ${text}`);
        }

        const data = await response.json();

        if (data.success) {
          toast.success(data.message || "Rate cards updated successfully!");
          setRateCards((prev) =>
            prev.map((card) =>
              rateCardIds.includes(card._id)
                ? {
                  ...card,
                  Description: newDescription || card.Description,
                  ServiceCharge: newServiceCharge
                    ? parseFloat(newServiceCharge)
                    : card.ServiceCharge,
                }
                : card
            )
          );
          if (newDescription && newDescription !== selectedDescription) {
            setDescriptions((prev) =>
              prev.map((desc) =>
                desc === selectedDescription ? newDescription : desc
              )
            );
          }
          setSelectedDescription(newDescription || "");
          setNewDescription("");
          setNewServiceCharge("");
          setSelectedIds([]);
        } else {
          toast.error(data.message || "Failed to update rate cards.");
        }
      } catch (err) {
        console.error("Error updating rate cards:", err);
        toast.error(`Error: ${err.message}`);
      }
    }
  };

  const filtered = rateCards
    .filter((card) =>
      selectedVendor ? card.shopId?.shopName === selectedVendor : true
    )
    .filter((card) =>
      selectedCategory ? card.category?.categoryName === selectedCategory : true
    )
    .filter((card) =>
      selectedDescription ? card.Description === selectedDescription : true
    );

  const totalPages = Math.ceil(filtered.length / limit);
  const current = filtered.slice((page - 1) * limit, page * limit);

  const downloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Rate Cards", 14, 22);

    const tableColumn = [
      "#",
      "Category",
      "Description",
      "Service Charge",
      "Vendor",
      "Selected",
    ];
    const tableRows = filtered.map((item, index) => [
      index + 1,
      item.category?.categoryName || "N/A",
      item.Description || "N/A",
      `${item.ServiceCharge || "N/A"}₹`,
      item.shopId?.shopName || "N/A",
      selectedIds.includes(item._id) ? "Yes" : "No",
    ]);

    doc.autoTable({
      startY: 30,
      head: [tableColumn],
      body: tableRows,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [8, 132, 196] },
    });

    doc.save("rate-cards.pdf");
  };

  return (
    <div className="space-y-12">
      <div className="relative flex flex-col min-w-0 break-words bg-white w-full shadow-lg rounded">
        <div className="rounded-t px-4 py-3 border-b">
          <h3 className="font-semibold text-base text-blueGray-700 mb-2 flex justify-between items-center">
            <span>
              Rate Cards{" "}
              <span className="text-sm text-gray-500">
                (Total: {filtered.length}, Selected: {selectedIds.length})
              </span>
            </span>
            <div className="flex space-x-4">
              <button
                onClick={downloadPDF}
                className="bg-[#0884c4] text-white px-4 py-2 rounded hover:bg-blue-600"
                style={{ backgroundColor: "#0884c4" }}
              >
                Download
              </button>
              <button
                onClick={handleDeleteSelected}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </h3>

          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <div className="w-full md:w-1/3">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Vendor
              </label>
              <select
                value={selectedVendor}
                onChange={(e) => {
                  setSelectedVendor(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 border border-blueGray-200 rounded focus:outline-none focus:ring text-sm"
              >
                <option value="">All Vendors</option>
                {vendors.map((vendor, idx) => (
                  <option key={idx} value={vendor}>
                    {vendor}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full md:w-1/3">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 border border-blueGray-200 rounded focus:outline-none focus:ring text-sm"
              >
                <option value="">All Categories</option>
                {categories.map((category, idx) => (
                  <option key={idx} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full md:w-1/3">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <select
                value={selectedDescription}
                onChange={handleSelectDescription}
                className="w-full px-3 py-2 border border-blueGray-200 rounded focus:outline-none focus:ring text-sm"
              >
                <option value="">Select Description</option>
                {descriptions.map((desc, idx) => (
                  <option key={idx} value={desc}>
                    {desc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end gap-4 mt-4">
            <div className="w-full md:w-1/3">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Description
              </label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="New Description"
                className="w-full px-3 py-2 border border-blueGray-200 rounded focus:outline-none focus:ring text-sm"
              />
            </div>
            <div className="w-full md:w-1/3">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Service Charge
              </label>
              <input
                type="number"
                value={newServiceCharge}
                onChange={(e) => setNewServiceCharge(e.target.value)}
                placeholder="New Service Charge"
                className="w-full px-3 py-2 border border-blueGray-200 rounded focus:outline-none focus:ring text-sm"
              />
            </div>
            <div className="w-full md:w-1/3">
              <button
                onClick={handleBulkUpdate}
                className="bg-[#11ADA3] text-white px-4 py-2 rounded hover:bg-teal-600"
                style={{ backgroundColor: "#11ADA3" }}
              >
                Update Rate Cards
              </button>
            </div>
          </div>
        </div>

        <div className="block w-full overflow-x-auto">
          <table className="items-center w-full bg-transparent border-collapse">
            <thead>
              <tr>
                {[
                  "#",
                  "Category",
                  "Description",
                  "Service Charge",
                  "Vendor",
                  "Action",
                  "",
                ].map((heading, idx) => (
                  <th
                    key={idx}
                    className="px-6 bg-blueGray-50 text-blueGray-500 border border-solid border-blueGray-100 py-3 text-xs uppercase font-semibold text-left"
                  >
                    {heading === "" ? (
                      <input
                        type="checkbox"
                        style={{
                          width: "18px",
                          height: "18px",
                          accentColor: "#11ADA3",
                          border: "2px solid #ccc",
                          borderRadius: "6px",
                          boxShadow:
                            "0 2px 4px rgba(0,0,0,0.3), inset 0 -2px 4px rgba(0,0,0,0.2)",
                          transform: "scale(1)",
                          transition: "all 0.2s ease-in-out",
                          cursor: "pointer",
                        }}
                        checked={
                          current.length > 0 &&
                          current.every((rateCard) =>
                            selectedIds.includes(rateCard._id)
                          )
                        }
                        onChange={handleSelectAll}
                        onMouseOver={(e) =>
                          (e.target.style.transform = "scale(1.1)")
                        }
                        onMouseOut={(e) =>
                          (e.target.style.transform = "scale(1)")
                        }
                      />
                    ) : (
                      heading
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {current.length > 0 ? (
                current.map((item, i) => (
                  <tr key={item._id}>
                    <td className="border-t-0 px-6 text-xs p-4">
                      {(page - 1) * limit + i + 1}
                    </td>
                    <td className="border-t-0 px-6 text-xs p-4">
                      {item.category?.categoryName || "N/A"}
                    </td>
                    <td className="border-t-0 px-6 text-xs p-4">
                      {item.Description || "N/A"}
                    </td>
                    <td className="border-t-0 px-6 text-xs p-4">
                      ₹{item.ServiceCharge || "N/A"}
                    </td>
                    <td className="border-t-0 px-6 text-xs p-4">
                      {item.shopId?.shopName || "N/A"}
                    </td>
                    <td className="border-t-0 px-6 text-xs p-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() =>
                            navigate(`/admin/editratecard/${item._id}`, {
                              state: item,
                            })
                          }
                          className="p-2 rounded-full hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-200 transition"
                          aria-label="Edit rate card"
                        >
                          <i className="fas fa-edit text-green-500 text-lg" />
                        </button>
                      </div>
                    </td>
                    <td className="border-t-0 px-6 text-xs p-4">
                      <input
                        type="checkbox"
                        style={{
                          width: "18px",
                          height: "18px",
                          accentColor: "#11ADA3",
                          border: "2px solid #ccc",
                          borderRadius: "6px",
                          boxShadow:
                            "0 2px 4px rgba(0,0,0,0.3), inset 0 -2px 4px rgba(0,0,0,0.2)",
                          transform: "scale(1)",
                          transition: "all 0.2s ease-in-out",
                          cursor: "pointer",
                        }}
                        checked={selectedIds.includes(item._id)}
                        onChange={() => handleSelectRateCard(item._id)}
                        onMouseOver={(e) =>
                          (e.target.style.transform = "scale(1.1)")
                        }
                        onMouseOut={(e) =>
                          (e.target.style.transform = "scale(1)")
                        }
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="7"
                    className="text-center p-4 text-sm text-gray-500"
                  >
                    No rate cards found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > limit && (
          <div className="flex justify-between items-center px-6 py-4">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page === totalPages}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default GetRateCard;