import express from "express";
import connectionPool from "./utils/db.mjs";

const app = express();
app.use(express.json());
const port = 4001;


app.get("/db-test", async (req, res) => {
  try {
    const result = await connectionPool.query("SELECT NOW()");
    res.json({
      message: "Database connected",
      time: result.rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database connection failed" });
  }
});

// Get all assignments - this must come BEFORE /assignments/:id
app.get("/assignments", async (req, res) => {
  try {
    console.log("Fetching all assignments...");
    const result = await connectionPool.query("SELECT * FROM assignments");
    console.log(`Found ${result.rows.length} assignments`);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching all assignments:", err);
    console.error("Error details:", err.message);
    res.status(500).json({ message: "Unable to get assignments" });
  }
});

// Get single assignment by ID - this must come AFTER /assignments
app.get("/assignments/:id", async (req, res) => {
  try {
    console.log(`Fetching assignment with ID: ${req.params.id}`);
    const result = await connectionPool.query("SELECT * FROM assignments WHERE assignment_id = $1", [req.params.id]);
    
    // Check if assignment exists
    if (result.rows.length === 0) {
      console.log(`Assignment with ID ${req.params.id} not found`);
      return res.status(404).json({ message: "Assignment not found" });
    }
    
    console.log(`Found assignment:`, result.rows[0]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`Error fetching assignment ${req.params.id}:`, err);
    console.error("Error details:", err.message);
    res.status(500).json({ message: "Unable to get assignment" });
  }
});


// Create new assignment
app.post("/assignments", async (req, res) => {
  const { title, content, category } = req.body;

  // Validate required fields
  if (!title || !content || !category) {
    return res.status(400).json({ 
      message: "Server could not create assignment because there are missing data from client" 
    });
  }

  // Validate field lengths (adjust these based on your actual database schema)
  if (title.length > 255) {
    return res.status(400).json({ 
      message: "Title is too long (max 255 characters)" 
    });
  }
  
  if (category.length > 100) {
    return res.status(400).json({ 
      message: "Category is too long (max 100 characters)" 
    });
  }

  try {
    const newAssignments = {
      ...req.body,
      created_at: new Date(),
      updated_at: new Date(),
      published_at: new Date(),
    }
    await connectionPool.query (
      `INSERT INTO assignments (title, content, category, created_at, updated_at, published_at) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        newAssignments.title,
        newAssignments.content,
        newAssignments.category,
        newAssignments.created_at,
        newAssignments.updated_at,
        newAssignments.published_at,
      ]
    )
    return res.status(201).json({
      message: "Created assignment successfully"
    })
  } catch (error){
    console.log(error)
    console.error("Error creating assignment:", error);
    return res.status(500).json({ 
      message: "Unable to create assignment" 
    })
  }
});

// Update assignment
app.put("/assignments/:id", async (req, res) => {
  const { id } = req.params;
  const { title, content, category } = req.body;

  // Validate required fields
  if (!title || !content || !category) {
    return res.status(400).json({ 
      message: "Server could not update assignment because there are missing data from client" 
    });
  }

  // Validate field lengths
  if (title.length > 255) {
    return res.status(400).json({ 
      message: "Title is too long (max 255 characters)" 
    });
  }
  
  if (category.length > 100) {
    return res.status(400).json({ 
      message: "Category is too long (max 100 characters)" 
    });
  }

  try {
    const updatedAssignments = {
      ...req.body,
      updated_at: new Date(),
    }
    
    console.log(`Attempting to update assignment ${id} with:`, updatedAssignments);
    
    const result = await connectionPool.query (
      `UPDATE assignments 
       SET title = $1, content = $2, category = $3, updated_at = $4 
       WHERE assignment_id = $5`,
      [
        updatedAssignments.title,
        updatedAssignments.content,
        updatedAssignments.category,
        updatedAssignments.updated_at,
        id,
      ]
    )

    console.log(`Update result - rowCount: ${result.rowCount}`);

    // Check if assignment was found and updated
    if (result.rowCount === 0) {
      console.log(`Assignment with ID ${id} not found`);
      return res.status(404).json({ message: "Assignment not found" });
    }

    console.log(`Updated assignment with ID ${id}`);
    return res.status(200).json({
      message: "Updated assignment successfully"
    })
  } catch (error){
    console.log(error)
    console.error("Error updating assignment:", error);
    return res.status(500).json({ 
      message: "Unable to update assignment" 
    })
  }
});

// Delete assignment
app.delete("/assignments/:id", async (req, res) => {
  const { id } = req.params;

  try {
    console.log(`Attempting to delete assignment ${id}`);
    
    const result = await connectionPool.query (
      `DELETE FROM assignments 
       WHERE assignment_id = $1`,
      [id]
    )

    console.log(`Delete result - rowCount: ${result.rowCount}`);

    // Check if assignment was found and deleted
    if (result.rowCount === 0) {
      console.log(`Assignment with ID ${id} not found`);
      return res.status(404).json({ message: "Assignment not found" });
    }

    console.log(`Deleted assignment with ID ${id}`);
    return res.status(200).json({
      message: "Deleted assignment successfully"
    })
  } catch (error){
    console.log(error)
    console.error("Error deleting assignment:", error);
    return res.status(500).json({ 
      message: "Unable to delete assignment" 
    })
  }
});



app.listen(port, () => {
  console.log(`Server is running at ${port}`);
});
