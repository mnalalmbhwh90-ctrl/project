const settings = {
    startHour: 8,
    endHour: 15,
    slotDuration: 20,
    breakStart: 11 * 60,
    breakEnd: 12 * 60
};

const courses = [
    { id: "MIS231", name: "برمجة صفحات الويب", lecturers: ["lec1", "lec2"] },
    { id: "MIS232", name: "قواعد البيانات", lecturers: ["lec2", "lec3"] },
    { id: "MIS331", name: "تحليل وتصميم النظم", lecturers: ["lec1", "lec3"] }
];

const lecturers = [
    { id: "lec1", name: "د. أحمد علي", days: ["2027-01-10 (الأحد)", "2027-01-11 (الاثنين)"] },
    { id: "lec2", name: "د. سارة محمود", days: ["2027-01-10 (الأحد)", "2027-01-12 (الثلاثاء)"] },
    { id: "lec3", name: "د. محمد حسن", days: ["2027-01-11 (الاثنين)", "2027-01-12 (الثلاثاء)"] }
];

let selectedCourse = null;
let selectedLecturer = null;
let selectedDay = null;
let selectedSlot = null;

let bookings = JSON.parse(localStorage.getItem("projectBookings")) || [];

function goToStep(stepNumber) {
    document.querySelectorAll(".step-section").forEach(sec => sec.classList.add("hidden"));
    document.getElementById(`step-${stepNumber}`).classList.remove("hidden");

    document.querySelectorAll(".stepper .step").forEach(step => {
        const num = parseInt(step.getAttribute("data-step"));
        if (num === stepNumber) {
            step.classList.add("active");
        } else {
            step.classList.remove("active");
        }
    });
}

function renderCourses() {
    const container = document.getElementById("courses-list");
    container.innerHTML = "";

    courses.forEach(course => {
        const lecNames = course.lecturers
            .map(id => lecturers.find(l => l.id === id).name)
            .join("، ");

        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
            <p><strong>${course.id}</strong></p>
            <h3>${course.name}</h3>
            <p>${lecNames}</p>
            <button type="button" onclick="selectCourse('${course.id}')">اختيار المساق</button>
        `;
        container.appendChild(card);
    });
}

function selectCourse(courseId) {
    selectedCourse = courses.find(c => c.id === courseId);
    renderLecturers();
    goToStep(2);
}

function renderLecturers() {
    document.getElementById("selected-course-title").textContent = `المساق: ${selectedCourse.name}`;
    const container = document.getElementById("lecturers-list");
    container.innerHTML = "";

    const courseLecturers = lecturers.filter(l => selectedCourse.lecturers.includes(l.id));

    courseLecturers.forEach(lec => {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
            <p>محاضر</p>
            <h3>${lec.name}</h3>
            <p>عدد أيام المناقشة: ${lec.days.length}</p>
            <button type="button" onclick="selectLecturer('${lec.id}')">اختيار المحاضر</button>
        `;
        container.appendChild(card);
    });
}

function selectLecturer(lecId) {
    selectedLecturer = lecturers.find(l => l.id === lecId);
    renderDays();
    goToStep(3);
}
function renderDays() {
    document.getElementById("selected-lecturer-title").textContent = `${selectedCourse.name} - ${selectedLecturer.name}`;
    const container = document.getElementById("days-list");
    container.innerHTML = "";

    const totalWorkMinutes = (settings.endHour - settings.startHour) * 60 - (settings.breakEnd - settings.breakStart);
    const totalSlotsPerDay = Math.floor(totalWorkMinutes / settings.slotDuration);

    selectedLecturer.days.forEach(day => {
        const parts = day.split(" ");
        const dateStr = parts[0];
        const dayName = parts[1] ? parts[1].replace(/[()]/g, "") : "";

        const bookedCount = bookings.filter(b => b.lecturerId === selectedLecturer.id && b.day === day).length;
        const availableCount = totalSlotsPerDay - bookedCount;

        const card = document.createElement("div");
        card.className = "card day-card";
        card.onclick = () => selectDay(day);
        card.innerHTML = `
            <div class="day-date">${dateStr}</div>
            <div class="day-name">${dayName}</div>
            <div class="day-slots">${availableCount} فترة متاحة</div>
        `;
        container.appendChild(card);
    });
}

function selectDay(day) {
    selectedDay = day;
    selectedSlot = null;
    document.getElementById("booking-form").classList.add("hidden");
    document.getElementById("empty-slot-placeholder").classList.remove("hidden");
    document.getElementById("slot-duration-label").textContent = `${settings.slotDuration} دقيقة لكل فترة`;
    renderSlots();
    goToStep(4);
}

function formatTime(totalMinutes) {
    const hrs = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
    const mins = (totalMinutes % 60).toString().padStart(2, "0");
    return `${hrs}:${mins}`;
}

function renderSlots() {
    document.getElementById("selected-day-title").textContent = `${selectedCourse.name} | ${selectedLecturer.name} | ${selectedDay}`;
    const container = document.getElementById("slots-container");
    container.innerHTML = "";

    const startMins = settings.startHour * 60;
    const endMins = settings.endHour * 60;
    let breakAdded = false;

    const grid = document.createElement("div");
    grid.className = "slots-grid";

    for (let current = startMins; current < endMins; current += settings.slotDuration) {
        if (current >= settings.breakStart && current < settings.breakEnd) {
            if (!breakAdded) {
                container.appendChild(grid);
                const breakDiv = document.createElement("div");
                breakDiv.className = "break-box";
                breakDiv.textContent = `استراحة من ${formatTime(settings.breakStart)} إلى ${formatTime(settings.breakEnd)}`;
                container.appendChild(breakDiv);
                
                const afterGrid = document.createElement("div");
                afterGrid.className = "slots-grid";
                afterGrid.id = "after-break-grid";
                container.appendChild(afterGrid);
                breakAdded = true;
            }
            continue;
        }

        const timeText = `${formatTime(current)} - ${formatTime(current + settings.slotDuration)}`;
        
        const isBooked = bookings.some(b => 
            b.lecturerId === selectedLecturer.id && 
            b.day === selectedDay && 
            b.slot === timeText
        );

        const slotDiv = document.createElement("div");
        slotDiv.className = `slot ${isBooked ? "booked" : "available"}`;
        slotDiv.innerHTML = `<div>${timeText}</div><small>${isBooked ? "محجوز" : "متاح"}</small>`;

        if (!isBooked) {
            slotDiv.onclick = () => selectTimeSlot(slotDiv, timeText);
        }

        const targetGrid = breakAdded ? document.getElementById("after-break-grid") : grid;
        targetGrid.appendChild(slotDiv);
    }
}

function selectTimeSlot(element, timeText) {
    document.querySelectorAll(".slot.selected").forEach(el => el.classList.remove("selected"));
    element.classList.add("selected");
    selectedSlot = timeText;

    document.getElementById("empty-slot-placeholder").classList.add("hidden");
    const form = document.getElementById("booking-form");
    form.classList.remove("hidden");
    document.getElementById("selected-slot-input").value = selectedSlot;
    clearErrors();
}
function clearErrors() {
    document.querySelectorAll(".error-msg").forEach(el => el.textContent = "");
}

document.getElementById("booking-form").addEventListener("submit", function(e) {
    e.preventDefault();
    clearErrors();

    const name = document.getElementById("student-name").value.trim().replace(/\s+/g, " ");
    const studentId = document.getElementById("student-id").value.trim();
    const email = document.getElementById("student-email").value.trim();
    const projectTitle = document.getElementById("project-title").value.trim();

    let isValid = true;

    const nameRegex = /^[\u0600-\u06FFa-zA-Z\s]{3,100}$/;
    if (!nameRegex.test(name)) {
        document.getElementById("name-error").textContent = "الاسم يجب أن يكون بين 3 و 100 حرف (عربي أو إنجليزي فقط بدون أرقام).";
        isValid = false;
    }

    const idRegex = /^\d{10}$/;
    if (!idRegex.test(studentId)) {
        document.getElementById("id-error").textContent = "الرقم الجامعي يجب أن يتكون من 10 أرقام فقط.";
        isValid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email) || email.length > 100) {
        document.getElementById("email-error").textContent = "يرجى إدخال بريد إلكتروني صحيح (بحد أقصى 100 حرف).";
        isValid = false;
    }

    if (projectTitle.length < 5 || projectTitle.length > 100) {
        document.getElementById("title-error").textContent = "عنوان المشروع يجب أن يكون بين 5 و 100 حرف.";
        isValid = false;
    }

    const alreadyBooked = bookings.some(b => 
        b.lecturerId === selectedLecturer.id && 
        b.day === selectedDay && 
        b.slot === selectedSlot
    );

 if (alreadyBooked || !selectedSlot) {
        alert("عذراً، هذه الفترة لم تعد متاحة!");
        isValid = false;
    }

    if (!isValid) return;

    const newBooking = {
        courseId: selectedCourse.id,
        lecturerId: selectedLecturer.id,
        day: selectedDay,
        slot: selectedSlot,
        studentName: name,
        studentId: studentId,
        email: email,
        projectTitle: projectTitle
    };

    bookings.push(newBooking);
    localStorage.setItem("projectBookings", JSON.stringify(bookings));

    alert(`تم تأكيد حجزك بنجاح!\nالموعد: ${selectedDay} الساعة ${selectedSlot}`);
    this.reset();
    this.classList.add("hidden");
    document.getElementById("empty-slot-placeholder").classList.remove("hidden");
    selectedSlot = null;
    renderSlots();
});

document.getElementById("back-to-courses").onclick = () => goToStep(1);
document.getElementById("back-to-lecturers").onclick = () => goToStep(2);
document.getElementById("back-to-days").onclick = () => goToStep(3);

renderCourses();
