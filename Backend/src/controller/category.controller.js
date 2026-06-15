const { Category } = require('../model/category.model.js');
const { Freelancer } = require('../model/freelancer.model.js');
const { uploadOnCloudinary } = require('../utils/cloudinary.js');

//Add Category
const addCategory = async (req, res) => {
  try {
    const { categoryName } = req.body;
    const avatarLocalPath = req.file?.path;

    if (!categoryName || !avatarLocalPath) {
      return res.status(400).json({
        success: false,
        message: "Category name and image are required."
      });
    }

    const profile = await uploadOnCloudinary(avatarLocalPath);

    if (!profile || !profile.url) {
      return res.status(500).json({
        success: false,
        message: "Error while uploading image to cloudinary."
      });
    }

    // 1️⃣ Create category
    const newCategory = await Category.create({ categoryName, catimg: profile.url });

    // 2️⃣ Get all admin services in this category
    const adminServices = await Service.find({
      category: newCategory._id,
      addedBy: { $ne: "vendor" } // Only admin services
    });

    // 3️⃣ Get all vendors
    const vendors = await Vendor.find({});

    // 4️⃣ Clone admin services for each vendor
    const clonedServices = [];
    for (const vendor of vendors) {
      for (const adminSvc of adminServices) {
        clonedServices.push({
          shopId: vendor._id,
          category: newCategory._id,
          serviceName: adminSvc.serviceName,
          Description: adminSvc.Description || "",
          price: adminSvc.price,
          duration: adminSvc.duration || "",
          addedBy: "vendor",
          clonedFrom: adminSvc._id,
          quantity: 1,
          visibleInCategory: true
        });
      }
    }

    if (clonedServices.length > 0) {
      await Service.insertMany(clonedServices);
    }

    res.status(201).json({
      success: true,
      message: 'Category added successfully and admin services cloned to all vendors.',
      data: newCategory
    });

  } catch (error) {
    console.error("Error in addCategory:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error.",
      error: error.message
    });
  }
};

//Get Category
const getCategory = async (req, res) => {
    try {
        const category = await Category.aggregate([
            {
                $project: {
                    __v: 0
                }
            }
        ]);

        if (category) {
            return res.json({
                success: true,
                messaging: "Data find Successfully.",
                data: category
            })
        }
    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        })
    }
}

//Get Category by Shop
const getcategoryByshop = async (req, res) => {
    try {
        const id = req.user._id;

        const data = await Freelancer.findById(id).populate("category");

        return res.json({
            success: true,
            data: data.category,
        });
    } catch (error) {
        console.error(error);
        return res.json({
            success: false,
            message: "Error in code.",
        });
    }
};


const getcategoryShop = async (req, res) => {
    try {
        const id = req.params.id; // ✅ fixed param name

        const data = await Freelancer.findById(id).populate("category");

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Freelancer not found.",
            });
        }

        return res.json({
            success: true,
            data: data.category,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Error in getcategoryShop.",
            error: error.message,
        });
    }
};

//Edit Category
const editCategory = async (req, res) => {
    try {
        const categoryId = req.params.id;
        const updateData = req.body;

        // Check if a new image (catimg) is provided
        if (req.file) {
            // Assuming you're uploading the image to Cloudinary or similar service
            const profile = await uploadOnCloudinary(req.file.path);

            if (!profile || !profile.url) {
                return res.status(500).json({
                    success: false,
                    message: "Error uploading image to Cloudinary."
                });
            }

            // If image upload is successful, update the catimg field with the new URL
            updateData.catimg = profile.url;
        }

        // Update the category with the new data
        const data = await Category.findByIdAndUpdate(categoryId, updateData, { new: true });

        if (data) {
            return res.json({
                success: true,
                message: "Category updated successfully.",
                data: data
            });
        } else {
            return res.json({
                success: false,
                message: "Category not updated."
            });
        }

    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};

//Delete Category
const deleteCategory = async (req, res) => {
    try {
        const categoryId = req.body.categoryId;

        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "Category ID is required."
            });
        }

        const data = await Category.findByIdAndDelete(categoryId);

        if (data) {
            return res.json({
                success: true,
                message: "Category Deleted.",
                deletedData: data
            });
        } else {
            return res.status(404).json({
                success: false,
                message: "Category not found."
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};

module.exports = { addCategory, getCategory, getcategoryByshop, getcategoryShop, editCategory, deleteCategory }
