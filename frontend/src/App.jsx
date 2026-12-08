
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "https://medislot-66gn.onrender.com";

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function App() {
  const [currentPage, setCurrentPage] = useState("Dashboard");
  const [apiEndpoint, setApiEndpoint] = useState("GET /api/doctors");
  const [apiResponse, setApiResponse] = useState(null);
const [apiStatus, setApiStatus] = useState(null);
const [slotDoctor, setSlotDoctor] = useState("D001");
const [slotDate, setSlotDate] = useState("2026-12-23");

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);

  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [doctorError, setDoctorError] = useState("");

  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");

  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState("");

  const [message, setMessage] = useState("");

  const today = getLocalDate();

  // Load doctors
  const fetchDoctors = async () => {
    try {
      setLoadingDoctors(true);
      setDoctorError("");

      const response = await fetch(`${API_URL}/api/doctors`);

      if (!response.ok) {
        throw new Error("Unable to load doctors.");
      }

      const data = await response.json();
      setDoctors(data);
    } catch (error) {
      setDoctorError("Unable to load doctors. Check your backend server.");
    } finally {
      setLoadingDoctors(false);
    }
  };

  // Load appointments
  const fetchAppointments = async () => {
    try {
      const response = await fetch(`${API_URL}/api/appointments`);

      if (!response.ok) {
        throw new Error("Unable to load appointments.");
      }

      const data = await response.json();
      setAppointments(data);
    } catch (error) {
      console.error("Appointment loading error:", error);
    }
  };

  // Load available slots
  const fetchAvailableSlots = async (selectedDoctorId, selectedDate) => {
    if (!selectedDoctorId || !selectedDate) {
      setAvailableSlots([]);
      setSelectedSlot("");
      return;
    }

    try {
      setLoadingSlots(true);
      setSlotError("");
      setAvailableSlots([]);
      setSelectedSlot("");

      const response = await fetch(
        `${API_URL}/api/doctors/${selectedDoctorId}/slots?date=${selectedDate}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load available slots.");
      }

      setAvailableSlots(data.availableSlots || []);

      if (!data.availableSlots || data.availableSlots.length === 0) {
        setSlotError("No available slots for this date.");
      }
    } catch (error) {
      setSlotError(error.message);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
    fetchAppointments();
  }, []);

  // Handle doctor selection
  const handleDoctorChange = (event) => {
    const value = event.target.value;

    setDoctorId(value);
    setAvailableSlots([]);
    setSelectedSlot("");
    setSlotError("");
    setMessage("");

    if (value && date) {
      fetchAvailableSlots(value, date);
    }
  };

  // Handle date selection
  const handleDateChange = (event) => {
    const value = event.target.value;

    setDate(value);
    setAvailableSlots([]);
    setSelectedSlot("");
    setSlotError("");
    setMessage("");

    if (doctorId && value) {
      fetchAvailableSlots(doctorId, value);
    }
  };

  // Open native calendar
  const openDatePicker = (event) => {
    const input = event.currentTarget;

    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
      } catch (error) {
        console.log("Use the calendar icon to select a date.");
      }
    }
  };

  // Book appointment
  const handleBooking = async (event) => {
    event.preventDefault();
    setMessage("");

    if (!date) {
      setMessage("Please select an appointment date.");
      return;
    }

    if (!selectedSlot) {
      setMessage("Please select an available time slot.");
      return;
    }

    const selectedDoctor = doctors.find(
      (item) => item.id === doctorId
    );

    if (!selectedDoctor) {
      setMessage("Please select a valid doctor.");
      return;
    }

    const selectedSlotDetails = availableSlots.find(
      (slot) => slot.startTime === selectedSlot
    );

    if (!selectedSlotDetails) {
      setMessage("Please select a valid available time slot.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          patientName,
          phone,
          doctor: selectedDoctor.specialization,
          doctorId: selectedDoctor.id,
          date,
          startTime: selectedSlotDetails.startTime,
          endTime: selectedSlotDetails.endTime,
          reason
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to book appointment.");
        return;
      }

      setMessage("Appointment booked successfully!");

      setPatientName("");
      setPhone("");
      setDoctorId("");
      setDate("");
      setReason("");
      setSelectedSlot("");
      setAvailableSlots([]);

      await fetchAppointments();
    } catch (error) {
      setMessage("Cannot connect to the backend server.");
    }
  };

  // Cancel appointment
  const handleCancelAppointment = async (appointmentId) => {
    const confirmCancel = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmCancel) return;

    try {
      const response = await fetch(
        `${API_URL}/api/appointments/${appointmentId}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Unable to cancel appointment.");
        return;
      }

      await fetchAppointments();
      alert("Appointment cancelled successfully!");
    } catch (error) {
      alert("Unable to connect to the backend.");
    }
  };

  const menuItems = [
    "Dashboard",
    "Book Appointment",
    "Appointments",
    "Doctors",
    "Doctor Schedule",
    "API Explorer",
    
  ];
  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="logo">MediSlot</div>

        <p className="sidebar-subtitle">
          Hospital Appointment System
        </p>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item}
              className={`menu-item ${
                currentPage === item ? "active" : ""
              }`}
              onClick={() => setCurrentPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <h1>{currentPage}</h1>
            <p>Welcome to MediSlot Hospital Management</p>
          </div>

          <div className="admin">Admin</div>
        </header>

        {/* DASHBOARD */}
        {currentPage === "Dashboard" && (
          <>
            <section className="welcome-card">
              <h2>Welcome to MediSlot!</h2>
              <p>
                Manage hospital appointments and doctor schedules
                easily from one place.
              </p>
            </section>

            <section className="stats">
              <div className="stat-card">
                <h3>Total Doctors</h3>
                <p>{doctors.length}</p>
              </div>

              <div className="stat-card">
                <h3>Total Appointments</h3>
                <p>{appointments.length}</p>
              </div>

              <div className="stat-card">
                <h3>Booked Appointments</h3>
                <p>
                  {appointments.filter(
                    (item) => item.status === "BOOKED"
                  ).length}
                </p>
              </div>
            </section>

            <section className="content-card">
              <h2>Quick Actions</h2>
              <p>Start managing your hospital appointments.</p>

              <button
                className="primary-button"
                onClick={() => setCurrentPage("Book Appointment")}
              >
                Book New Appointment
              </button>
            </section>
          </>
        )}

        {/* BOOK APPOINTMENT */}
        {currentPage === "Book Appointment" && (
          <section className="content-card booking-card">
            <h2>Book an Appointment</h2>

            <p>
              Select a doctor, date and available time slot.
            </p>

            <form onSubmit={handleBooking}>
              <label>Patient Name</label>

              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Enter patient name"
                required
              />

              <label>Phone Number</label>

              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
                pattern="[0-9]{10}"
                title="Enter a 10-digit phone number"
                required
              />

              <label>Select Doctor</label>

              <select
                value={doctorId}
                onChange={handleDoctorChange}
                required
              >
                <option value="">Choose a doctor</option>

                {doctors.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} - {item.specialization}
                  </option>
                ))}
              </select>

              <label htmlFor="appointment-date">
                Appointment Date
              </label>

              <input
                id="appointment-date"
                type="date"
                value={date}
                min={today}
                onChange={handleDateChange}
                onClick={openDatePicker}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    openDatePicker(event);
                  }
                }}
                style={{
                  display: "block",
                  width: "100%",
                  minHeight: "45px",
                  padding: "10px",
                  cursor: "pointer",
                  colorScheme: "light",
                  appearance: "auto"
                }}
                required
              />

              <label>Available Time Slots</label>

              {!doctorId || !date ? (
                <p className="helper-text">
                  Select a doctor and date to view available slots.
                </p>
              ) : loadingSlots ? (
                <p className="helper-text">
                  Loading available slots...
                </p>
              ) : (
                <>
                  {availableSlots.length > 0 && (
                    <div className="slot-grid">
                      {availableSlots.map((slot) => (
                        <button
                          type="button"
                          key={slot.startTime}
                          className={
                            selectedSlot === slot.startTime
                              ? "slot-button selected-slot"
                              : "slot-button"
                          }
                          onClick={() => setSelectedSlot(slot.startTime)}
                        >
                          {slot.startTime} - {slot.endTime}
                        </button>
                      ))}
                    </div>
                  )}

                  {slotError && (
                    <p className="helper-text">{slotError}</p>
                  )}
                </>
              )}

              <label>Reason for Visit</label>

              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason for appointment"
                required
              />

              <button
                type="submit"
                className="primary-button"
                disabled={!selectedSlot || loadingSlots}
              >
                Book Appointment
              </button>
            </form>

            {message && (
              <p className="success-message">{message}</p>
            )}
          </section>
        )}
        
        {/* APPOINTMENTS */}
        {currentPage === "Appointments" && (
          <AppointmentsPage
            appointments={appointments}
            onCancel={handleCancelAppointment}
          />
        )}

        {/* DOCTORS */}
        {currentPage === "Doctors" && (
          <section>
            <h2 className="doctors-heading">Our Doctors</h2>

            <p className="doctors-description">
              Meet our experienced medical specialists.
            </p>

            {loadingDoctors && <p>Loading doctors...</p>}

            {doctorError && (
              <div className="content-card">
                <p>{doctorError}</p>

                <button
                  className="primary-button"
                  onClick={fetchDoctors}
                >
                  Try Again
                </button>
              </div>
            )}

            {!loadingDoctors && !doctorError && (
              <div className="doctors-grid">
                {doctors.map((item) => (
                  <div className="doctor-card" key={item.id}>
                    <div className="doctor-avatar">
                      {item.name
                        .replace("Dr. ", "")
                        .split(" ")
                        .map((word) => word[0])
                        .join("")}
                    </div>

                    <h3>{item.name}</h3>

                    <span className="doctor-specialization">
                      {item.specialization}
                    </span>

                    <p className="doctor-detail">
                      <strong>Experience:</strong>{" "}
                      {item.experience || "Experienced Specialist"}
                    </p>

                    <p className="doctor-detail">
                      <strong>Working hours:</strong>{" "}
                      {item.workStart} - {item.workEnd}
                    </p>

                    <p className="doctor-detail">
                      <strong>Working days:</strong>{" "}
                      {item.workingDays
                        .map((day) =>
                          ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day]
                        )
                        .join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* DOCTOR SCHEDULE */}
       {currentPage === "Doctor Schedule" && (
  <DoctorAvailabilityCalendar
    doctors={doctors}
    appointments={appointments}
  />
)}
        

        {/* API EXPLORER */}
       {currentPage === "API Explorer" && (
  <section className="content-card api-explorer">
    <h2>API Explorer</h2>
    <p>Test MediSlot backend API endpoints directly.</p>

    <div className="api-request">
      <label>Select API Endpoint</label>

      <select
  id="apiEndpoint"
  value={apiEndpoint}
  onChange={(e) => setApiEndpoint(e.target.value)}
>
        <option value="GET /api/doctors">GET - View All Doctors</option>
        <option value="GET /api/appointments">GET - View Appointments</option>
        <option value="GET /api/health">GET - Check API Health</option>
    <option value="GET_SLOTS">
  GET - Check Doctor Available Slots
</option>
       <option value="POST /api/appointments">
  POST - Book an Appointment
</option>
      </select>
      {apiEndpoint === "GET_SLOTS" && (
  <div className="api-request-body">
    <label>Select Doctor</label>
    <select
  id="slotDoctor"
  value={slotDoctor}
  onChange={(e) => setSlotDoctor(e.target.value)}
>
      {doctors.map((doctor) => (
        <option key={doctor.id} value={doctor.id}>
          {doctor.name}
        </option>
      ))}
    </select>

    <label>Select Date</label>
    <input
  type="date"
  id="slotDate"
  value={slotDate}
  onChange={(e) => setSlotDate(e.target.value)}
/>
  </div>
)}
      {apiEndpoint === "POST /api/appointments" && (
  <div className="api-request-body">
    <h3>Booking Request Body</h3>
    <textarea
      id="apiRequestBody"
      rows="8"
      defaultValue={JSON.stringify({
        doctorId: "D002",
        patientId: "P001",
        date: "2026-12-23",
        startTime: "10:00"
      }, null, 2)}
    />
  </div>
)}

      <button
        onClick={async () => {
          const endpoint = document.getElementById("apiEndpoint").value;
          const [method, path] =
  endpoint === "GET_SLOTS"
    ? ["GET", ""]
    : endpoint.split(" ");
          const requestPath =
  endpoint === "GET_SLOTS"
    ? `/api/doctors/${slotDoctor}/slots?date=${slotDate}`
    : path;
          const requestBody =
  method === "POST"
    ? JSON.parse(document.getElementById("apiRequestBody").value)
    : undefined;

          try {
            const response = await fetch(`https://medislot-66gn.onrender.com${requestPath}`, {
  method,
  headers: {
    "Content-Type": "application/json"
  },
  ...(requestBody && {
    body: JSON.stringify(requestBody)
  })
});

            const data = await response.json();

           setApiStatus(response.status);
            setApiResponse(data);
          } catch (error) {
           setApiStatus("ERROR");
          setApiResponse({
           message: "API request failed. Check whether the backend is running."
        });
          }
        }}
      >
        Send Request
      </button>
      {apiResponse && (
  <div className="api-response">
    <h3>API Response</h3>

    <p>
      HTTP Status: <strong>{apiStatus}</strong>
    </p>

    <pre>
      {JSON.stringify(apiResponse, null, 2)}
    </pre>
  </div>
)}
    </div>
  </section>
)}

       

      </main>
    </div>
  );
}

// --------------------------------------------------
// AESTHETIC APPOINTMENTS COMPONENT
// --------------------------------------------------

function AppointmentsPage({ appointments, onCancel }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredAppointments = appointments.filter((item) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (item.patientName || "").toLowerCase().includes(searchText) ||
      (item.doctorName || item.doctor || "").toLowerCase().includes(searchText) ||
      (item.phone || "").toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "ALL" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const bookedCount = appointments.filter(
    (item) => item.status === "BOOKED"
  ).length;

  const cancelledCount = appointments.filter(
    (item) => item.status === "CANCELLED"
  ).length;

  const completedCount = appointments.filter(
    (item) => item.status === "COMPLETED"
  ).length;

  return (
    <section className="appointments-page">

      <div className="appointments-intro">
        <div>
          <span className="appointments-eyebrow">
            PATIENT MANAGEMENT
          </span>
          <h2>Appointments Overview</h2>
          <p>Manage and track all your hospital appointments.</p>
        </div>

        <div className="appointment-total">
          <span>Total Appointments</span>
          <strong>{appointments.length}</strong>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="appointment-summary">

        <div className="appointment-summary-card">
          <div className="summary-icon booked-icon">✓</div>
          <div>
            <span>Booked</span>
            <h3>{bookedCount}</h3>
          </div>
        </div>

        <div className="appointment-summary-card">
          <div className="summary-icon completed-icon">★</div>
          <div>
            <span>Completed</span>
            <h3>{completedCount}</h3>
          </div>
        </div>

        <div className="appointment-summary-card">
          <div className="summary-icon cancelled-icon">×</div>
          <div>
            <span>Cancelled</span>
            <h3>{cancelledCount}</h3>
          </div>
        </div>

      </div>

      {/* SEARCH AND FILTER */}
      <div className="appointments-toolbar">
        <div className="appointment-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search patient, doctor or phone..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          className="appointment-filter"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="ALL">All Appointments</option>
          <option value="BOOKED">Booked</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* APPOINTMENT CARDS */}
      <div className="appointments-results-heading">
        <h3>Appointment Records</h3>
        <span>{filteredAppointments.length} records found</span>
      </div>

      {filteredAppointments.length === 0 ? (
        <div className="appointments-empty">
          <div className="empty-icon">♡</div>
          <h3>No appointments found</h3>
          <p>
            Try changing your search or filter to find appointments.
          </p>
        </div>
      ) : (
        <div className="appointments-grid">

          {filteredAppointments.map((item) => {
            const patientInitials = (item.patientName || "Patient")
              .split(" ")
              .map((word) => word[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            const status = (item.status || "BOOKED").toUpperCase();

            return (
              <article className="appointment-card" key={item.id}>

                <div className="appointment-card-top">
                  <div className="patient-profile">
                    <div className="patient-avatar">
                      {patientInitials}
                    </div>

                    <div>
                      <h3>{item.patientName || "Patient"}</h3>
                      <span>{item.phone || "Phone not available"}</span>
                    </div>
                  </div>

                  <span className={`status-badge status-${status.toLowerCase()}`}>
                    {status}
                  </span>
                </div>

                <div className="appointment-card-divider"></div>

                <div className="appointment-doctor">
                  <div className="doctor-mini-avatar">Dr</div>
                  <div>
                    <span>CONSULTING DOCTOR</span>
                    <h4>{item.doctorName || item.doctor || "Doctor"}</h4>
                  </div>
                </div>

                <div className="appointment-details">

                  <div className="appointment-detail-item">
                    <span className="detail-icon">▦</span>
                    <div>
                      <small>Appointment Date</small>
                      <strong>{item.date || "Not available"}</strong>
                    </div>
                  </div>

                  <div className="appointment-detail-item">
                    <span className="detail-icon">◷</span>
                    <div>
                      <small>Appointment Time</small>
                      <strong>
                        {item.startTime
                          ? `${item.startTime} - ${item.endTime}`
                          : "Not available"}
                      </strong>
                    </div>
                  </div>

                </div>

                <div className="appointment-reason">
                  <span>Reason for visit</span>
                  <p>{item.reason || "General consultation"}</p>
                </div>

                <div className="appointment-card-footer">
                  <span className="appointment-id">
                    ID: {item.id}
                  </span>

                  {status === "BOOKED" ? (
                    <button
                      className="cancel-appointment-button"
                      onClick={() => onCancel(item.id)}
                    >
                      Cancel Appointment
                    </button>
                  ) : (
                    <span className="appointment-closed-label">
                      {status === "CANCELLED"
                        ? "Appointment cancelled"
                        : "Visit completed"}
                    </span>
                  )}
                </div>

              </article>
            );
          })}

        </div>
      )}

    </section>
  );
}
function DoctorAvailabilityCalendar({ doctors, appointments }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDoctor, setSelectedDoctor] = useState("ALL");
  const [selectedDate, setSelectedDate] = useState("");

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const selectedDateAppointments = appointments.filter(
  (appointment) =>
    appointment.date === selectedDate &&
    (selectedDoctor === "ALL" ||
      appointment.doctorId === selectedDoctor)
);

const bookedCount = selectedDateAppointments.filter(
  (appointment) => appointment.status === "BOOKED"
).length;

const cancelledCount = selectedDateAppointments.filter(
  (appointment) => appointment.status === "CANCELLED"
).length;

const totalCount = selectedDateAppointments.length;
  const getDayStatus = (dateString) => {
  const dayOfWeek = new Date(`${dateString}T12:00:00`).getDay();

  const dayDoctors = selectedDoctor === "ALL"
    ? doctors
    : doctors.filter((doctor) => doctor.id === selectedDoctor);

  const workingDoctors = dayDoctors.filter((doctor) =>
    doctor.workingDays.includes(dayOfWeek)
  );

  if (workingDoctors.length === 0) {
    return "non-working";
  }

  const bookedAppointments = appointments.filter(
    (appointment) =>
      appointment.date === dateString &&
      appointment.status !== "CANCELLED" &&
      workingDoctors.some((doctor) => doctor.id === appointment.doctorId)
  );

  const bookedCount = bookedAppointments.length;

  if (bookedCount === 0) return "available";

const totalCapacity = workingDoctors.reduce((total, doctor) => {
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const workingMinutes =
    toMinutes(doctor.workEnd) - toMinutes(doctor.workStart);

  const lunchMinutes =
    toMinutes(doctor.lunchBreak.end) -
    toMinutes(doctor.lunchBreak.start);

  const availableMinutes = workingMinutes - lunchMinutes;

  return total + Math.floor(
    availableMinutes / doctor.slotDurationMinutes
  );
}, 0);

if (bookedCount >= totalCapacity) return "full";

return "partial";
};

  const monthName = currentMonth.toLocaleString("default", {
    month: "long"
  });

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const formatDate = (day) => {
    const date = new Date(year, month, day);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
  };

  return (
    <section className="content-card">
      <h2>Doctor Availability Calendar</h2>

      <p>View doctor availability and booked appointments.</p>

      <div className="calendar-header">
        <button onClick={goToPreviousMonth}>
          Previous
        </button>

        <h3>{monthName} {year}</h3>

        <button onClick={goToNextMonth}>
          Next
        </button>
      </div>

      <select
        value={selectedDoctor}
        onChange={(e) => setSelectedDoctor(e.target.value)}
      >
        <option value="ALL">All Doctors</option>

        {doctors.map((doctor) => (
          <option key={doctor.id} value={doctor.id}>
            {doctor.name}
          </option>
        ))}
      </select>
<div className="calendar-legend">
  <span><i className="legend-dot available-dot"></i> Available</span>
  <span><i className="legend-dot partial-dot"></i> Partially Booked</span>
  <span><i className="legend-dot full-dot"></i> Fully Booked</span>
  <span><i className="legend-dot non-working-dot"></i> Non-working</span>
</div>
      <div className="calendar-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
          (day) => (
            <div key={day} className="calendar-day-name">
              {day}
            </div>
          )
        )}

        {Array.from({ length: firstDay }).map((_, index) => (
          <div key={`empty-${index}`} />
        ))}

        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;
          const date = formatDate(day);

          return (
            <button
           key={date}
            className={`calendar-date ${getDayStatus(date)}`}
            onClick={() => setSelectedDate(date)}
            >
              {day}
          </button>
          );
        })}
      </div>
{selectedDate && (
  <div className="daily-summary">
    <div className="summary-card">
      <h3>{totalCount}</h3>
      <p>Total Appointments</p>
    </div>

    <div className="summary-card">
      <h3>{bookedCount}</h3>
      <p>Booked</p>
    </div>

    <div className="summary-card">
      <h3>{cancelledCount}</h3>
      <p>Cancelled</p>
    </div>
  </div>
)}
     {selectedDate && (
  <div className="selected-date-details">
    <h3>Appointments for {selectedDate}</h3>

    {appointments.filter(
      (appointment) =>
        appointment.date === selectedDate &&
        appointment.status !== "CANCELLED" &&
        (selectedDoctor === "ALL" ||
          appointment.doctorId === selectedDoctor)
    ).length === 0 ? (
      <p>No appointments booked for this date.</p>
    ) : (
      appointments
        .filter(
          (appointment) =>
            appointment.date === selectedDate &&
            appointment.status !== "CANCELLED" &&
            (selectedDoctor === "ALL" ||
              appointment.doctorId === selectedDoctor)
        )
        .map((appointment) => {
          const doctor = doctors.find(
            (item) => item.id === appointment.doctorId
          );

          return (
            <div className="calendar-appointment-card" key={appointment.id}>
              <h4>{appointment.patientName || "Patient"}</h4>
              <p>Doctor: {doctor?.name || "Doctor"}</p>
              <p>Time: {appointment.startTime} - {appointment.endTime}</p>
              <p>Status: {appointment.status}</p>
            </div>
          );
        })
    )}
  </div>
)}
    </section>
  );
}
export default App;