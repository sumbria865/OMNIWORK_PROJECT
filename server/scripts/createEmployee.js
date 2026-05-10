const prisma = require('../src/config/database')

async function run() {
  try {
    const employee = await prisma.employee.create({
      data: {
        userId: "69efc0c2ace48a3eec2a2b97",
        employeeCode: `EMP${Date.now()}`, // ✅ FIX
        designation: "Engineer",
        department: "Engineering",
        dateOfJoining: new Date(),
        documents: []
      }
    })

    console.log("✅ Employee created:", employee)
  } catch (err) {
    console.error("❌ Error:", err.message)
  } finally {
    await prisma.$disconnect()
  }
}

run()