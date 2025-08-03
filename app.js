let draggedCell = null;
let draggedFromSidebar = false;

// title edit functions
document.querySelectorAll('.timetable thead th').forEach((th, index) => {
    if (index !== 0) {
        th.setAttribute('contenteditable', 'true');
        th.setAttribute('title', 'Click to edit period title');
        th.classList.add('editable-header');
    }
});

document.getElementById('resetPeriodsBtn').addEventListener('click', () => {
    const ths = document.querySelectorAll('.timetable thead th');
    ths.forEach((th, index) => {
      if (index !== 0) {
        th.textContent = `Period ${index}`;
      }
    });
  
    localStorage.removeItem('periodTitles');
  });   

function savePeriodTitles() {
    const titles = [];
    document.querySelectorAll('.timetable thead th').forEach((th, index) => {
        if (index !== 0) {
            titles.push(th.textContent.trim());
        }
    });
    localStorage.setItem('periodTitles', JSON.stringify(titles));
}
function loadPeriodTitles() {
    const titles = JSON.parse(localStorage.getItem('periodTitles') || '[]');
    if (!titles.length) return;

    const ths = document.querySelectorAll('.timetable thead th');
    titles.forEach((title, i) => {
        if (ths[i + 1]) { // skip first column (Day)
            ths[i + 1].textContent = title;
        }
    });
}
window.addEventListener('DOMContentLoaded', () => {
    loadPeriodTitles();
});

document.querySelectorAll('.timetable thead th').forEach((th, index) => {
    if (index !== 0) {
        th.addEventListener('input', savePeriodTitles);
    }
});


// ========== Helper: make any subject draggable ==========
function makeSubjectDraggable(subjectEl) {
    subjectEl.addEventListener('dragstart', (e) => {
        draggedCell = subjectEl;
        draggedFromSidebar = true;

        // Get subject text from child span
        const subjectSpan = subjectEl.querySelector('span');
        const subject = subjectSpan ? subjectSpan.textContent : subjectEl.textContent;
        const teacher = subjectEl.getAttribute('data-teacher');

        const payload = {
            subject,
            teacher
        };

        e.dataTransfer.setData('application/json', JSON.stringify(payload));
    });
}

function saveSubjectsToLocalStorage() {
    const subjects = [];

    document.querySelectorAll('#subjectList .subject').forEach(subjectEl => {
        const subject = subjectEl.querySelector('span')?.textContent.trim();
        const teacher = subjectEl.getAttribute('data-teacher');
        if (subject && teacher) {
            subjects.push({ subject, teacher });
        }
    });

    localStorage.setItem('subjects', JSON.stringify(subjects));
}

function createSubjectElement(subject, teacher) {
    const wrapper = document.createElement('div');
    wrapper.className = 'subject';
    wrapper.draggable = true;
    wrapper.setAttribute('data-teacher', teacher);

    makeSubjectDraggable(wrapper);

    // Create a span for the subject text
    const subjectSpan = document.createElement('span');
    subjectSpan.textContent = subject;

    // Create delete button
    const deleteBtn = document.createElement('span');
    deleteBtn.textContent = ' ×';
    deleteBtn.className = 'delete-btn';
    deleteBtn.style.cursor = 'pointer';
    deleteBtn.style.color = 'red';
    deleteBtn.style.marginLeft = '10px';

    deleteBtn.addEventListener('click', () => {
        wrapper.remove();
        saveSubjectsToLocalStorage();
    });

    // Append both parts
    wrapper.appendChild(subjectSpan);
    wrapper.appendChild(deleteBtn);

    return wrapper;
}


// ========== Add Subject Form Handler ==========
document.getElementById('addSubjectForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const subject = document.getElementById('subjectInput').value.trim();
    const teacher = document.getElementById('teacherInput').value.trim();

    if (!subject || !teacher) return;

    // const newSubject = document.createElement('div');
    // newSubject.className = 'subject';
    // newSubject.draggable = true;
    // newSubject.innerHTML = `${subject}`;
    // newSubject.setAttribute('data-teacher', teacher);

    const newSubject = createSubjectElement(subject, teacher);
    makeSubjectDraggable(newSubject);
    document.getElementById('subjectList').appendChild(newSubject);
    document.getElementById('addSubjectForm').reset();


    // Save to localStorage
    saveSubjectsToLocalStorage();
});

// ========== Drag + Drop for Timetable Cells ==========
document.querySelectorAll('.timetable td').forEach(cell => {
    cell.setAttribute('draggable', true);
    cell.setAttribute('title', 'Double-click to remove subject');
    cell.addEventListener('dragstart', (e) => {
        if (cell.textContent.trim() !== "") {
            draggedCell = cell;
            draggedFromSidebar = false;

            const subject = cell.getAttribute('data-subject');
            const teacher = cell.getAttribute('data-teacher');

            const payload = {
                subject: subject || '',
                teacher: teacher || ''
            };

            e.dataTransfer.setData('application/json', JSON.stringify(payload));
        } else {
            e.preventDefault();
        }
    });

    cell.addEventListener('dragover', (e) => {
        e.preventDefault();
        cell.classList.add('over');
    });

    cell.addEventListener('dragleave', () => {
        cell.classList.remove('over');
    });

    cell.addEventListener('drop', (e) => {
        e.preventDefault();
        cell.classList.remove('over');

        const payload = JSON.parse(e.dataTransfer.getData('application/json'));
        const { subject, teacher } = payload;

        if (!draggedFromSidebar && draggedCell !== cell) {
            // Move logic
            draggedCell.textContent = '';
            draggedCell.removeAttribute('data-subject');
            draggedCell.removeAttribute('data-teacher');
        }

        cell.innerHTML = `${subject}<span class="teacher">${teacher}</span>`;
        cell.setAttribute('data-subject', subject);
        cell.setAttribute('data-teacher', teacher);
    });

    cell.addEventListener('dblclick', () => {
        cell.innerHTML = '';
        cell.removeAttribute('data-subject');
        cell.removeAttribute('data-teacher');
    });
});

function loadSubjectsFromLocalStorage() {
    const storedSubjects = JSON.parse(localStorage.getItem('subjects') || '[]');
    storedSubjects.forEach(({ subject, teacher }) => {
        const subjectEl = createSubjectElement(subject, teacher);
        makeSubjectDraggable(subjectEl);
        document.getElementById('subjectList').appendChild(subjectEl);
    });
    // storedSubjects.forEach(({ subject, teacher }) => {
    //     const subjectEl = document.createElement('div');
    //     subjectEl.className = 'subject';
    //     subjectEl.draggable = true;
    //     subjectEl.innerHTML = subject;
    //     subjectEl.setAttribute('data-teacher', teacher);

    //     document.getElementById('subjectList').appendChild(subjectEl);
    // });
}

// Load subjects on page load
loadSubjectsFromLocalStorage();

document.getElementById('exportPdfBtn').addEventListener('click', () => {
    const timetable = document.querySelector('.timetable');

    const opt = {
        margin: 0.5,
        filename: 'timetable.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'A4', orientation: 'landscape' }
    };

    html2pdf().set(opt).from(timetable).save();
});