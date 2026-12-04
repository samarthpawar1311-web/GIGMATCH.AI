import { requestSchemas } from "../validation.js";

export default async function attendanceRoutes(app) {
  app.get("/attendance", {
    config: { zod: { query: requestSchemas.attendanceQuery } }
  }, async request => {
    const attendance = await app.repository.getAttendance(request.query);
    return { success: true, count: attendance.length, data: attendance };
  });

  app.post("/attendance", {
    config: { zod: { body: requestSchemas.attendanceBody } }
  }, async (request, reply) => {
    const record = await app.repository.addAttendance(request.body);
    return reply.code(201).send({
      success: true,
      message: "Attendance logged successfully",
      data: record
    });
  });

  app.post("/attendance/bulk-import", {
    config: { zod: { body: requestSchemas.attendanceBulkBody } }
  }, async (request, reply) => {
    const added = await app.repository.bulkAddAttendance(request.body.records);
    return reply.code(201).send({
      success: true,
      message: `Successfully logged ${added.length} attendance records`,
      count: added.length,
      data: added
    });
  });
}
