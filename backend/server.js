

const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// --------------------------------------------------
// IN-MEMORY DATA
// --------------------------------------------------

const doctors = [
  {
    id: "D001",
    name: "Dr. Arjun Sharma",
    specialization: "Cardiology",
    experience: "10 years",
    workingDays: [1, 2, 3, 4, 5],
    workStart: "09:00",
    workEnd: "17:00",
    slotDurationMinutes: 30,
    lunchBreak: { start: "13:00", end: "14:00" }
  },
  {
    id: "D002",
    name: "Dr. Priya Mehta",
    specialization: "Dermatology",
    experience: "8 years",
    workingDays: [1, 2, 3, 4, 5, 6],
    workStart: "10:00",
    workEnd: "18:00",
    slotDurationMinutes: 30,
    lunchBreak: { start: "13:00", end: "14:00" }
  },
  {
    id: "D003",
    name: "Dr. Rahul Verma",
    specialization: "Orthopedics",
    experience: "12 years",
    workingDays: [1, 2, 3, 4, 5],
    workStart: "09:00",
    workEnd: "17:00",
    slotDurationMinutes: 30,
    lunchBreak: { start: "13:00", end: "14:00" }
  },
  {
    id: "D004",
    name: "Dr. Sneha Rao",
    specialization: "Pediatrics",
    experience: "7 years",
    workingDays: [1, 2, 3, 4, 5, 6],
    workStart: "09:00",
    workEnd: "16:00",
    slotDurationMinutes: 30,
    lunchBreak: { start: "13:00", end: "14:00" }
  },
  {
    id: "D005",
    name: "Dr. Amit Kumar",
    specialization: "General Medicine",
    experience: "9 years",
    workingDays: [1, 2, 3, 4, 5],
    workStart: "10:00",
    workEnd: "18:00",
    slotDurationMinutes: 30,
    lunchBreak: { start: "13:00", end: "14:00" }
  },
  {
    id: "D006",
    name: "Dr. Neha Patel",
    specialization: "ENT",
    experience: "6 years",
    workingDays: [2, 3, 4, 5, 6],
    workStart: "09:00",
    workEnd: "17:00",
    slotDurationMinutes: 30,
    lunchBreak: { start: "13:00", end: "14:00" }
  }
];

const patients = [
  { id: "P001", name: "Rahul Sharma", phone: "9876543210", email: "rahul@example.com" },
  { id: "P002", name: "Priya Singh", phone: "9876543211", email: "priya@example.com" },
  { id: "P003", name: "Amit Verma", phone: "9876543212", email: "amit@example.com" },
  { id: "P004", name: "Sneha Patel", phone: "9876543213", email: "sneha@example.com" },
  { id: "P005", name: "Karan Kumar", phone: "9876543214", email: "karan@example.com" },
  { id: "P006", name: "Ananya Rao", phone: "9876543215", email: "ananya@example.com" },
  { id: "P007", name: "Vikram Das", phone: "9876543216", email: "vikram@example.com" },
  { id: "P008", name: "Meera Nair", phone: "9876543217", email: "meera@example.com" }
];

let appointments = [];
let nextAppointmentId = 1;
let nextPatientId = 9;

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

function timeToMinutes(time) {
  if (
    typeof time !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    return null;
  }

  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

// FIXED DATE VALIDATION: avoids UTC timezone conversion
function isValidDate(date) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);

  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

function isPastDate(date) {
  return date < getTodayString();
}

function isPastTime(date, time) {
  if (date !== getTodayString()) return false;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return timeToMinutes(time) <= currentMinutes;
}

function getTodayString() {
  const today = new Date();

  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function sendError(res, status, error, message, details = {}) {
  return res.status(status).json({
    error,
    message,
    details
  });
}

function findDoctor(doctorId) {
  return doctors.find((doctor) => doctor.id === doctorId);
}

function hasTimeOverlap(start1, end1, start2, end2) {
  return start1 < end2 && start2 < end1;
}

function getNearestAvailableSlots(doctorId, date, requestedStart) {
  const doctor = findDoctor(doctorId);

  if (!doctor) return [];

  const start = timeToMinutes(doctor.workStart);
  const end = timeToMinutes(doctor.workEnd);
  const duration = doctor.slotDurationMinutes;
  const lunchStart = timeToMinutes(doctor.lunchBreak.start);
  const lunchEnd = timeToMinutes(doctor.lunchBreak.end);

  const suggestions = [];

  for (let minute = start; minute + duration <= end; minute += duration) {
    const slotStart = minutesToTime(minute);
    const slotEnd = minutesToTime(minute + duration);

    if (minute < lunchEnd && minute + duration > lunchStart) continue;
    if (isPastTime(date, slotStart)) continue;

    const occupied = appointments.some((appointment) =>
      appointment.doctorId === doctorId &&
      appointment.date === date &&
      appointment.status !== "CANCELLED" &&
      hasTimeOverlap(
        minute,
        minute + duration,
        timeToMinutes(appointment.startTime),
        timeToMinutes(appointment.endTime)
      )
    );

    if (!occupied) {
      suggestions.push({
        startTime: slotStart,
        endTime: slotEnd
      });
    }
  }

  return suggestions
    .sort((a, b) =>
      Math.abs(timeToMinutes(a.startTime) - requestedStart) -
      Math.abs(timeToMinutes(b.startTime) - requestedStart)
    )
    .slice(0, 3);
}

// --------------------------------------------------
// BASIC ROUTES
// --------------------------------------------------

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to MediSlot Hospital Appointment API",
    status: "Running"
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "MediSlot API is healthy"
  });
});

// --------------------------------------------------
// DOCTOR ROUTES
// --------------------------------------------------

app.get("/api/doctors", (req, res) => {
  const { specialization } = req.query;

  let result = doctors;

  if (specialization) {
    result = doctors.filter((doctor) =>
      doctor.specialization.toLowerCase() === specialization.toLowerCase()
    );
  }

  res.json(result);
});

app.get("/api/doctors/:id", (req, res) => {
  const doctor = findDoctor(req.params.id);

  if (!doctor) {
    return sendError(res, 404, "DOCTOR_NOT_FOUND", "Doctor not found");
  }

  res.json(doctor);
});

// --------------------------------------------------
// AVAILABLE SLOT ROUTE
// --------------------------------------------------

app.get("/api/doctors/:id/slots", (req, res) => {
  const doctor = findDoctor(req.params.id);
  const { date } = req.query;

  if (!doctor) {
    return sendError(res, 404, "DOCTOR_NOT_FOUND", "Doctor not found");
  }

  if (!isValidDate(date)) {
    return sendError(
      res,
      400,
      "INVALID_DATE",
      "Please provide a valid date in YYYY-MM-DD format"
    );
  }

  if (isPastDate(date)) {
    return sendError(
      res,
      400,
      "PAST_DATE",
      "Cannot check appointments for a past date"
    );
  }

  const [year, month, dayOfMonth] = date.split("-").map(Number);
  const selectedDate = new Date(year, month - 1, dayOfMonth);
  const day = selectedDate.getDay();

  if (!doctor.workingDays.includes(day)) {
    return sendError(
      res,
      422,
      "NON_WORKING_DAY",
      "Doctor is not available on this day"
    );
  }

  const start = timeToMinutes(doctor.workStart);
  const end = timeToMinutes(doctor.workEnd);
  const duration = doctor.slotDurationMinutes;

  const lunchStart = timeToMinutes(doctor.lunchBreak.start);
  const lunchEnd = timeToMinutes(doctor.lunchBreak.end);

  const availableSlots = [];

  for (let minute = start; minute + duration <= end; minute += duration) {
    const slotStart = minutesToTime(minute);
    const slotEnd = minutesToTime(minute + duration);

    const duringLunch =
      minute < lunchEnd && minute + duration > lunchStart;

    if (duringLunch || isPastTime(date, slotStart)) {
      continue;
    }

    const occupied = appointments.some((appointment) =>
      appointment.doctorId === doctor.id &&
      appointment.date === date &&
      appointment.status !== "CANCELLED" &&
      hasTimeOverlap(
        minute,
        minute + duration,
        timeToMinutes(appointment.startTime),
        timeToMinutes(appointment.endTime)
      )
    );

    if (!occupied) {
      availableSlots.push({
        startTime: slotStart,
        endTime: slotEnd
      });
    }
  }

  res.json({
    doctorId: doctor.id,
    doctorName: doctor.name,
    date,
    availableSlots
  });
});

// --------------------------------------------------
// PATIENT ROUTES
// --------------------------------------------------

app.get("/api/patients", (req, res) => {
  res.json(patients);
});

app.post("/api/patients", (req, res) => {
  const { name, phone, email } = req.body;

  if (!name || !phone) {
    return sendError(
      res,
      400,
      "MISSING_FIELDS",
      "Patient name and phone are required"
    );
  }

  if (!/^\d{10}$/.test(String(phone))) {
    return sendError(
      res,
      400,
      "INVALID_PHONE",
      "Phone number must contain 10 digits"
    );
  }

  const existing = patients.find(
    (patient) => patient.phone === String(phone)
  );

  if (existing) {
    return res.status(200).json(existing);
  }

  const patient = {
    id: `P${String(nextPatientId++).padStart(3, "0")}`,
    name: String(name).trim(),
    phone: String(phone),
    email: email || ""
  };

  patients.push(patient);

  res.status(201).json(patient);
});

// --------------------------------------------------
// BOOK APPOINTMENT
// --------------------------------------------------

app.post("/api/appointments", (req, res) => {
  const {
    patientName,
    phone,
    doctor,
    doctorId,
    date,
    startTime,
    endTime,
    reason,
    patientId
  } = req.body;

  if (
    !patientName ||
    !phone ||
    !doctorId ||
    !date ||
    !startTime ||
    !endTime
  ) {
    return sendError(
      res,
      400,
      "MISSING_FIELDS",
      "Patient name, phone, doctor, date, start time and end time are required"
    );
  }

  if (!/^\d{10}$/.test(String(phone))) {
    return sendError(
      res,
      400,
      "INVALID_PHONE",
      "Phone number must contain 10 digits"
    );
  }

  if (!isValidDate(date)) {
    return sendError(
      res,
      400,
      "INVALID_DATE",
      "Please provide a valid date"
    );
  }

  if (isPastDate(date)) {
    return sendError(
      res,
      400,
      "PAST_DATE",
      "Cannot book an appointment for a past date"
    );
  }

  const selectedDoctor = findDoctor(doctorId);

  if (!selectedDoctor) {
    return sendError(
      res,
      404,
      "DOCTOR_NOT_FOUND",
      "Selected doctor does not exist"
    );
  }

  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  if (start === null || end === null || end <= start) {
    return sendError(
      res,
      400,
      "INVALID_TIME",
      "Please provide valid appointment times"
    );
  }

  const duration = selectedDoctor.slotDurationMinutes;

  if (end - start !== duration) {
    return sendError(
      res,
      422,
      "INVALID_SLOT_DURATION",
      `Appointment duration must be ${duration} minutes`
    );
  }

  if (
    start < timeToMinutes(selectedDoctor.workStart) ||
    (start - timeToMinutes(selectedDoctor.workStart)) % duration !== 0
  ) {
    return sendError(
      res,
      422,
      "INVALID_SLOT_ALIGNMENT",
      "Selected time does not match the doctor's slot schedule"
    );
  }

  const [year, month, dayOfMonth] = date.split("-").map(Number);
  const selectedDate = new Date(year, month - 1, dayOfMonth);

  if (!selectedDoctor.workingDays.includes(selectedDate.getDay())) {
    return sendError(
      res,
      422,
      "NON_WORKING_DAY",
      "Doctor does not work on this day"
    );
  }

  const workStart = timeToMinutes(selectedDoctor.workStart);
  const workEnd = timeToMinutes(selectedDoctor.workEnd);

  if (start < workStart || end > workEnd) {
    return sendError(
      res,
      422,
      "OUTSIDE_WORKING_HOURS",
      "Selected time is outside the doctor's working hours"
    );
  }

  const lunchStart = timeToMinutes(selectedDoctor.lunchBreak.start);
  const lunchEnd = timeToMinutes(selectedDoctor.lunchBreak.end);

  if (hasTimeOverlap(start, end, lunchStart, lunchEnd)) {
    return sendError(
      res,
      422,
      "LUNCH_BREAK",
      "Doctor is unavailable during lunch break"
    );
  }

  if (isPastTime(date, startTime)) {
    return sendError(
      res,
      400,
      "PAST_TIME",
      "Cannot book a time that has already passed"
    );
  }

  const doctorConflict = appointments.find((appointment) =>
    appointment.doctorId === doctorId &&
    appointment.date === date &&
    appointment.status !== "CANCELLED" &&
    hasTimeOverlap(
      start,
      end,
      timeToMinutes(appointment.startTime),
      timeToMinutes(appointment.endTime)
    )
  );

  if (doctorConflict) {
    return sendError(
      res,
      409,
      "DOCTOR_SLOT_CONFLICT",
      "This doctor already has an appointment during the selected time",
      {
        conflictingAppointment: {
          startTime: doctorConflict.startTime,
          endTime: doctorConflict.endTime
        },
        suggestions: getNearestAvailableSlots(doctorId, date, start)
      }
    );
  }

  let selectedPatient = patientId
    ? patients.find((patient) => patient.id === patientId)
    : patients.find((patient) => patient.phone === String(phone));

  if (patientId && !selectedPatient) {
    return sendError(
      res,
      404,
      "PATIENT_NOT_FOUND",
      "Patient not found"
    );
  }

  if (!selectedPatient) {
    selectedPatient = {
      id: `P${String(nextPatientId++).padStart(3, "0")}`,
      name: String(patientName).trim(),
      phone: String(phone),
      email: ""
    };

    patients.push(selectedPatient);
  }

  const patientConflict = appointments.find((appointment) =>
    appointment.patientId === selectedPatient.id &&
    appointment.date === date &&
    appointment.status !== "CANCELLED" &&
    hasTimeOverlap(
      start,
      end,
      timeToMinutes(appointment.startTime),
      timeToMinutes(appointment.endTime)
    )
  );

  if (patientConflict) {
    return sendError(
      res,
      409,
      "PATIENT_SLOT_CONFLICT",
      "This patient already has another appointment during the selected time"
    );
  }

  const newAppointment = {
    id: `A${String(nextAppointmentId++).padStart(3, "0")}`,
    doctorId: selectedDoctor.id,
    doctor: selectedDoctor.specialization,
    doctorName: selectedDoctor.name,
    patientId: selectedPatient.id,
    patientName: selectedPatient.name,
    phone: selectedPatient.phone,
    date,
    startTime,
    endTime,
    reason: reason || "",
    status: "BOOKED",
    createdAt: new Date().toISOString()
  };

  appointments.push(newAppointment);

  res.status(201).json({
    message: "Appointment booked successfully",
    appointment: newAppointment
  });
});

// --------------------------------------------------
// GET ALL APPOINTMENTS
// --------------------------------------------------

app.get("/api/appointments", (req, res) => {
  let result = [...appointments];

  const { doctorId, patientId, date, status } = req.query;

  if (doctorId) {
    result = result.filter((item) => item.doctorId === doctorId);
  }

  if (patientId) {
    result = result.filter((item) => item.patientId === patientId);
  }

  if (date) {
    result = result.filter((item) => item.date === date);
  }

  if (status) {
    result = result.filter(
      (item) => item.status === status.toUpperCase()
    );
  }

  result.sort((a, b) =>
    `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
  );

  res.json(result);
});

// --------------------------------------------------
// GET ONE APPOINTMENT
// --------------------------------------------------

app.get("/api/appointments/:id", (req, res) => {
  const appointment = appointments.find(
    (item) => item.id === req.params.id
  );

  if (!appointment) {
    return sendError(
      res,
      404,
      "APPOINTMENT_NOT_FOUND",
      "Appointment not found"
    );
  }

  res.json(appointment);
});

// --------------------------------------------------
// CANCEL APPOINTMENT
// --------------------------------------------------

app.delete("/api/appointments/:id", (req, res) => {
  const appointment = appointments.find(
    (item) => item.id === req.params.id
  );

  if (!appointment) {
    return sendError(
      res,
      404,
      "APPOINTMENT_NOT_FOUND",
      "Appointment not found"
    );
  }

  if (appointment.status === "CANCELLED") {
    return sendError(
      res,
      400,
      "ALREADY_CANCELLED",
      "Appointment is already cancelled"
    );
  }

  appointment.status = "CANCELLED";

  res.json({
    message: "Appointment cancelled successfully",
    appointment
  });
});

// --------------------------------------------------
// RESCHEDULE APPOINTMENT
// --------------------------------------------------

app.put("/api/appointments/:id/reschedule", (req, res) => {
  const appointment = appointments.find(
    (item) => item.id === req.params.id
  );

  if (!appointment) {
    return sendError(
      res,
      404,
      "APPOINTMENT_NOT_FOUND",
      "Appointment not found"
    );
  }

  if (appointment.status === "CANCELLED") {
    return sendError(
      res,
      400,
      "APPOINTMENT_CANCELLED",
      "Cancelled appointments cannot be rescheduled"
    );
  }

  const { date, startTime, endTime } = req.body;

  if (!date || !startTime || !endTime) {
    return sendError(
      res,
      400,
      "MISSING_FIELDS",
      "Date, start time and end time are required"
    );
  }

  const doctor = findDoctor(appointment.doctorId);

  if (!doctor) {
    return sendError(
      res,
      404,
      "DOCTOR_NOT_FOUND",
      "Doctor not found"
    );
  }

  if (!isValidDate(date) || isPastDate(date)) {
    return sendError(
      res,
      400,
      "INVALID_DATE",
      "Please select a valid future date"
    );
  }

  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  if (start === null || end === null || end - start !== doctor.slotDurationMinutes) {
    return sendError(
      res,
      400,
      "INVALID_TIME",
      "Invalid appointment time or duration"
    );
  }

  if (
    start < timeToMinutes(doctor.workStart) ||
    (start - timeToMinutes(doctor.workStart)) % doctor.slotDurationMinutes !== 0
  ) {
    return sendError(
      res,
      422,
      "INVALID_SLOT_ALIGNMENT",
      "Selected time does not match the doctor's slot schedule"
    );
  }

  const [year, month, dayOfMonth] = date.split("-").map(Number);
  const selectedDate = new Date(year, month - 1, dayOfMonth);

  if (!doctor.workingDays.includes(selectedDate.getDay())) {
    return sendError(
      res,
      422,
      "NON_WORKING_DAY",
      "Doctor does not work on this day"
    );
  }

  if (
    start < timeToMinutes(doctor.workStart) ||
    end > timeToMinutes(doctor.workEnd)
  ) {
    return sendError(
      res,
      422,
      "OUTSIDE_WORKING_HOURS",
      "Selected time is outside working hours"
    );
  }

  if (hasTimeOverlap(
    start,
    end,
    timeToMinutes(doctor.lunchBreak.start),
    timeToMinutes(doctor.lunchBreak.end)
  )) {
    return sendError(
      res,
      422,
      "LUNCH_BREAK",
      "Doctor is unavailable during lunch"
    );
  }

  if (isPastTime(date, startTime)) {
    return sendError(
      res,
      400,
      "PAST_TIME",
      "Cannot reschedule to a time that has passed"
    );
  }

  const conflict = appointments.find((item) =>
    item.id !== appointment.id &&
    item.doctorId === appointment.doctorId &&
    item.date === date &&
    item.status !== "CANCELLED" &&
    hasTimeOverlap(
      start,
      end,
      timeToMinutes(item.startTime),
      timeToMinutes(item.endTime)
    )
  );
  if (conflict) {
    return sendError(
      res,
      409,
      "DOCTOR_SLOT_CONFLICT",
      "This slot is already booked",
      {
        suggestions: getNearestAvailableSlots(
          appointment.doctorId,
          date,
          start
        )
      }
    );
  }

  const patientConflict = appointments.find((item) =>
    item.id !== appointment.id &&
    item.patientId === appointment.patientId &&
    item.date === date &&
    item.status !== "CANCELLED" &&
    hasTimeOverlap(
      start,
      end,
      timeToMinutes(item.startTime),
      timeToMinutes(item.endTime)
    )
  );
  if (patientConflict) {
    return sendError(
      res,
      409,
      "PATIENT_SLOT_CONFLICT",
      "Patient already has another appointment at this time"
    );
  }

  appointment.date = date;
  appointment.startTime = startTime;
  appointment.endTime = endTime;

  res.json({
    message: "Appointment rescheduled successfully",
    appointment
  });
});

// --------------------------------------------------
// START SERVER
// --------------------------------------------------

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`MediSlot backend running at http://localhost:${PORT}`);
});