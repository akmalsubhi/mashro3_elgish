// ----------------------------------------------------------------------
// ***** تم نقل دالة validateFormForPrint() إلى هنا لكي تكون في النطاق العام ومتاحة لزر حفظ PDF *****
// ----------------------------------------------------------------------

// ===== دالة تحقق الحقول المطلوبة (الآن في النطاق العام) =====
function validateFormForPrint() {
    // حقول مفروض تتعبأ مع التسميات العربية للبانر
    const requiredSingles = {
        requestingAuthority: 'الجهة الطالبة',
        inspection: 'بشأن المعاينة',
        city: 'المدينة',
        address: 'العنوان',
        siteInfo: 'بيانات الموقع',
        area: 'المساحة',
        floorsCount: 'عدد الطوابق',
        owner: 'المالك/المسئول',
        recommendations: 'التوصيات'
    };

    // مجموعات (تُعامل كمجموعة واحدة) — رقم الكتاب + تاريخه، وتاريخ "من"
    const requiredGroups = [{
        ids: ['licenseNumber', 'day', 'month', 'year'],
        label: 'رقم الكتاب أو تاريخه'
    }, {
        ids: ['fromDay', 'fromMonth', 'fromYear'],
        label: 'تاريخ الصلاحية (من)'
    }];

    // نظف أي علامات خطأ سابقة
    document.querySelectorAll('.field-error').forEach(el => el.classList.remove('field-error'));

    const missing = [];
    let firstMissingEl = null;

    // تحقق الحقول الفردية
    Object.keys(requiredSingles).forEach(id => {
        const el = document.getElementById(id);
        if (!el) { // لو مش موجود العنصر اعتبره ناقص (أمان)
            missing.push(requiredSingles[id]);
            return;
        }
        const val = String(el.value || '').trim();
        if (!val) {
            missing.push(requiredSingles[id]);
            el.classList.add('field-error');
            if (!firstMissingEl) firstMissingEl = el;
        }
    });

    // تحقق المجموعات (أي عنصر مفقود في المجموعة يعني المجموعة ناقصة)
    requiredGroups.forEach(group => {
        const anyMissing = group.ids.some(id => {
            const el = document.getElementById(id);
            if (!el) return true;
            return !String(el.value || '').trim();
        });
        if (anyMissing) {
            missing.push(group.label);
            group.ids.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.add('field-error');
                if (el && !firstMissingEl) firstMissingEl = el;
            });
        }
    });

    const banner = document.getElementById('validationBanner');

    if (missing.length > 0) {
        // نص البانر مفصّل بالأسماء
        const text = 'الرجاء تعبئة الحقول التالية قبل الطباعة: ' + missing.join('، ');







        if (banner) {
            banner.textContent = text;
            banner.style.display = 'block';
        } else {
            // لا شيء هنا، نعتمد فقط على التركيز التلقائي
        }

        // فوكس على أول حقل ناقص إن وُجد
        if (firstMissingEl && typeof firstMissingEl.focus === 'function') {
            try {
                firstMissingEl.focus();
            } catch (e) {}
        }

        // اخفاء البانر بعد 4 ثواني
        setTimeout(() => {
            if (banner) banner.style.display = 'none';
        }, 8000);

        return false;
    }

    // كل شيء تمام
    if (banner) banner.style.display = 'none';
    return true;
}
// ----------------------------------------------------------------------
// ***** نهاية دالة validateFormForPrint() *****
// ----------------------------------------------------------------------


document.addEventListener('DOMContentLoaded', function() {
    attachSmartDateMove([
        ['day', 'month'],
        ['month', 'year'],
        ['fromDay', 'fromMonth'],
        ['fromMonth', 'fromYear'],
        ['toDay', 'toMonth'],
        ['toMonth', 'toYear']
    ]);
    window.addEventListener('beforeprint', function() {
        // نعرض تحذير لكن بعض المتصفحات لا تسمح بالإلغاء الكامل
        if (!validateFormForPrint()) {

        }
    });
    // ******** تم إزالة التعريف الداخلي لدالة validateFormForPrint من هنا ********

    // ---------- منع طباعة الزر مباشرة بدون تحقق ----------
    const printBtn = document.getElementById('printBtn');
    if (printBtn) {
        // 2. إضافة مستمع لحدث النقر
        printBtn.addEventListener('click', function(event) {
            // 3. منع أي سلوك افتراضي للزر (خطوة احترازية)
            event.preventDefault();

            // 4. استدعاء دالة التحقق من الحقول
            const isFormValid = validateFormForPrint();

            // 5. إذا كانت الحقول صالحة، قم بالطباعة
            if (isFormValid) {
                // لا توجد أخطاء، استدعِ نافذة الطباعة
                window.print();
            }
            // إذا لم تكن صالحة، لن يحدث شيء آخر.
            // دالة validateFormForPrint() قد عرضت بالفعل رسالة الخطأ.
        });
    }

    // ---------- قبل الطباعة (تحذير) لأن Ctrl+P لا يمنع دائماً ----------
    window.addEventListener('beforeprint', function(ev) {
        // فقط نفعل التحقق ونترك الدالة تضع التركيز على الحقل الناقص
        validateFormForPrint();
        // نلغي التحذير المنبثق لعدم إيقاف التفاعل
        // إذا كنا نستخدم زر الطباعة داخل الصفحة، لن يظهر هذا التحذير
    });

    // ================================================================
    // === 1. منع تجاوز 6 أسطر في خانة التوصيات ======================
    // ================================================================
    const areaInput = document.getElementById('area');

    const floorsInput = document.getElementById('floorsCount');

    if (floorsInput) {
        // السماح بكتابة أرقام وحروف زي "أرضي + 5"
        floorsInput.addEventListener('keydown', function(e) {
            // لو المستخدم ضغط على المسطرة
            if (e.key === ' ') {
                const {
                    selectionStart
                } = floorsInput;
                const val = floorsInput.value;

                // ناخد الجزء اللي قبل الكيرسور
                const before = val.slice(0, selectionStart);

                // نلاقي آخر رقم قبل المسطرة
                const match = before.match(/(\d+)(?!.*\d)/);

                if (match) {
                    const numEnd = match.index + match[0].length;

                    // لو الكيرسور فعلاً بعد الرقم مباشرة
                    if (numEnd === selectionStart) {
                        // نتأكد إن الرقم مش متبوع بـ "طابق" بالفعل
                        const afterPart = val.slice(numEnd);
                        if (!afterPart.trim().startsWith('طابق')) {
                            e.preventDefault(); // نمنع المسافة الأصلية
                            const newVal = val.slice(0, selectionStart) + ' طابق ' + val.slice(selectionStart);
                            floorsInput.value = newVal;

                            // نحرك الكيرسور بعد الكلمة
                            const newPos = selectionStart + 7; // عدد حروف " طابق " = 6 + 1 احتياط
                            floorsInput.setSelectionRange(newPos, newPos);

                            // نحفظ في localStorage
                            localStorage.setItem('floorsCount', newVal);
                            return;
                        }
                    }
                }
            }
        });

        // حفظ عادي لأي تعديل
        floorsInput.addEventListener('input', function() {
            localStorage.setItem('floorsCount', floorsInput.value);
        });

        // استرجاع القيمة المحفوظة
        const saved = localStorage.getItem('floorsCount');
        if (saved) floorsInput.value = saved;
    }

    const textarea = document.getElementById('recommendations');
    if (textarea) {
        // تصحيح فوري عند تحميل الصفحة (لو البيانات من localStorage فيها زيادة)
        setTimeout(() => {
            const lines = textarea.value.split(/\r?\n/);
            if (lines.length > 6) {
                textarea.value = lines.slice(0, 6).join('\n');
            }
        }, 100);

        // منع كتابة سطر سابع أثناء الكتابة
        textarea.addEventListener('input', () => {
            const lines = textarea.value.split(/\r?\n/);
            if (lines.length > 6) {
                textarea.value = lines.slice(0, 6).join('\n');
            }
            localStorage.setItem('recommendations', textarea.value);
        });

        // استرجاع القيمة عند التحميل
        const savedRec = localStorage.getItem('recommendations');
        if (savedRec) {
            const lines = savedRec.split(/\r?\n/).slice(0, 6);
            textarea.value = lines.join('\n');
        }
    }

    // ================================================================
    // === 2. حفظ واسترجاع باقي الحقول ================================
    // ================================================================
    const formData = JSON.parse(localStorage.getItem('formData') || '{}');

    document.querySelectorAll('input, textarea').forEach(input => {
        if (formData[input.id]) input.value = formData[input.id];
        input.addEventListener('input', () => {
            formData[input.id] = input.value;
            localStorage.setItem('formData', JSON.stringify(formData));
        });
    });

    // === للـ div contenteditable (خانة المساحة) ===
    const areaDiv = document.getElementById('area');
    if (areaDiv) {
        const savedArea = localStorage.getItem('area');
        if (savedArea) areaDiv.innerText = savedArea;

        areaDiv.addEventListener('input', () => {
            localStorage.setItem('area', areaDiv.innerText);
        });
    }

    // ================================================================
    // === 3. تحميل PDF ===============================================
    // ================================================================
    function downloadPDF() {
        // نتحقق أولاً
        if (!validateFormForPrint()) return; // لو فيه حقول ناقصة نوقف العملية

        const element = document.querySelector('.page');
        const opt = {
            margin: 10,
            filename: 'شهادة_صلاحية_الجيزة_معدلة.pdf',
            image: {
                type: 'jpeg',
                quality: 0.98
            },
            html2canvas: {
                scale: 2
            },
            jsPDF: {
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            }
        };
        if (typeof html2pdf === 'undefined') return window.print();
        html2pdf().set(opt).from(element).save();
    }

    // ================================================================
    // === 4. الانتقال بين حقول التاريخ ===============================
    // ================================================================
    function toWesternDigits(str) {
        const map = {
            '٠': '0',
            '١': '1',
            '٢': '2',
            '٣': '3',
            '٤': '4',
            '٥': '5',
            '٦': '6',
            '٧': '7',
            '٨': '8',
            '٩': '9'
        };
        return String(str || '').replace(/[٠-٩]/g, ch => map[ch]);
    }

    function toEasternDigits(str) {
        const eastern = '٠١٢٣٤٥٦٧٨٩';
        return String(str || '').replace(/\d/g, d => eastern[Number(d)]);
    }

    function attachSmartDateMove(idsPairs) {
        // idsPairs: [['day','month'], ['month','year'], ...]
        idsPairs.forEach(([srcId, destId]) => {
            const src = document.getElementById(srcId);
            const dest = document.getElementById(destId);
            if (!src || !dest) return;

            // تأكد maxlength مضبوط
            const max = parseInt(src.getAttribute('maxlength') || '2', 10);

            // عند أي تغيير (كتابة أو لصق) افحص الطول بعد تحويل الأرقام
            const tryMove = () => {
                const valWestern = toWesternDigits(src.value).replace(/\D/g, '');
                if (valWestern.length >= max) {
                    // تأكد أن القيمة المعروضة لا تزال ضمن الحد، وضع الفوكس على التالي
                    setTimeout(() => {
                        dest.focus();
                        if (typeof dest.select === 'function') dest.select();
                    }, 0);
                }
            };

            src.addEventListener('input', tryMove);

            // معالجة اللصق بشكل فوري: لو المستخدم لصق "22/05/2025" مثلاً نوزع القيم
            src.addEventListener('paste', function(ev) {
                // نسمح للـ paste يحصل ثم نحلل المحتوى بعد تَرَك المتصفح يضعه
                setTimeout(() => {
                    const pasted = src.value || '';
                    // لو اللصق فيه شرطة أو slash، حاول تفصل القيم وتوزعها
                    const parts = pasted.split(/[-\/\s\.]/).filter(Boolean);
                    if (parts.length > 1) {
                        // ضع الجزء الأول في src، والباقي في dest (أول جزئين فقط)
                        src.value = parts[0].slice(0, max);
                        const remain = parts[1] || '';
                        // حوّل لأرقام عربية لو الحقل الأصلي يستخدمها (اختياري)
                        dest.value = remain.slice(0, parseInt(dest.getAttribute('maxlength') || '2', 10));
                        // حدث input على كل حقل للتعامل مع بقية المنطق
                        src.dispatchEvent(new Event('input', {
                            bubbles: true
                        }));
                        dest.dispatchEvent(new Event('input', {
                            bubbles: true
                        }));
                        dest.focus();
                        if (typeof dest.select === 'function') dest.select();
                        return;
                    }
                    // وإلا نفحص عادي
                    tryMove();
                }, 1);
            });
        });
    }



    // ================================================================
    // === 5. رقم الكتاب (أرقام فقط، 4 خانات، وتحويل للأرقام العربية) =
    // ================================================================
    document.querySelectorAll('input.book-number').forEach(input => {
        // يسهّل ظهور لوحة أرقام على الموبايل
        input.setAttribute('inputmode', 'numeric');

        const western = '0123456789';
        const eastern = '٠١٢٣٤٥٦٧٨٩';

        // تحويل سلسلة: يحول الأرقام الغربية إلى عربية هندية
        function toEasternDigits(str) {
            return String(str).replace(/[0-9]/g, d => eastern[Number(d)]);
        }

        // تنظيف: يبقي فقط الأرقام العربية الهندية
        function keepOnlyEasternDigits(str) {
            return String(str).replace(/[^\u0660-\u0669]/g, '');
        }

        // عند التحميل: لو فيه قيمة مخزنة أو مسبقاً، نطبعها بالأرقام العربية
        if (input.value) {
            let v = toEasternDigits(input.value);
            v = keepOnlyEasternDigits(v).slice(0, 4);
            input.value = v;
        }

        input.addEventListener('input', function(e) {
            // نأخذ القيمة، نبدل الأرقام الغربية بالعربية ثم نمنع أي محارف غير أرقام
            let v = toEasternDigits(this.value);
            v = keepOnlyEasternDigits(v);

            // نطبق حد الطول (4 خانات)
            if (v.length > 4) {
                v = v.slice(0, 4);
                // هذا السطر يعرض حد نصي باللون الأحمر إذا تعدى الحد
                this.style.border = '2px solid red';
            } else {
                this.style.border = '';
            }

            // ضع القيمة المحوّلة
            this.value = v;
        });

        // نمنع لصق محارف غير مناسبة: نُعالِج الـ paste فوراً
        input.addEventListener('paste', function(ev) {
            ev.preventDefault();
            const text = (ev.clipboardData || window.clipboardData).getData('text') || '';
            let v = toEasternDigits(text);
            v = keepOnlyEasternDigits(v).slice(0, 4);
            // نضيف الجزء الملصوق مكان التحديد الحالي
            const start = this.selectionStart || 0;
            const end = this.selectionEnd || 0;
            const before = this.value.slice(0, start);
            const after = this.value.slice(end);
            let newVal = (before + v + after);
            newVal = keepOnlyEasternDigits(newVal).slice(0, 4);
            this.value = newVal;
            // نطلق حدث input ليحفظه الأنظمة الأخرى (مثل الـ formData listener)
            const evt = new Event('input', {
                bubbles: true
            });
            this.dispatchEvent(evt);
        });
    });

    // ================================================================
    // === 6. تحديث تاريخ "حتى" تلقائيًا (سنة +1) ====================
    // ================================================================
    (function updateNextYearDateArabicAware() {
        // تحويل الأرقام العربية -> غربية
        function toWesternDigits(str) {
            const map = {
                '٠': '0',
                '١': '1',
                '٢': '2',
                '٣': '3',
                '٤': '4',
                '٥': '5',
                '٦': '6',
                '٧': '7',
                '٨': '8',
                '٩': '9'
            };
            return String(str || '').replace(/[٠-٩]/g, ch => map[ch]);
        }
        // تحويل الأرقام الغربية -> عربية
        function toEasternDigits(str) {
            const eastern = '٠١٢٣٤٥٦٧٨٩';
            return String(str || '').replace(/\d/g, d => eastern[Number(d)]);
        }

        function update() {
            const dayEl = document.getElementById("fromDay");
            const monthEl = document.getElementById("fromMonth");
            const yearEl = document.getElementById("fromYear");
            const toDayEl = document.getElementById("toDay");
            const toMonthEl = document.getElementById("toMonth");
            const toYearEl = document.getElementById("toYear");
            if (!dayEl || !monthEl || !yearEl || !toDayEl || !toMonthEl || !toYearEl) return;

            // ناخد القيم ونحوّلها لغربية للتعامل العددي
            const dayW = toWesternDigits(dayEl.value).trim();
            const monthW = toWesternDigits(monthEl.value).trim();
            const yearW = toWesternDigits(yearEl.value).trim();

            // شرط: عندنا يوم وشهر وسنة كاملة (4 أرقام)
            if (dayW && monthW && yearW && yearW.length === 4 && /^\d+$/.test(yearW)) {
                const nextYearW = String(parseInt(yearW, 10) + 1);
                // نرجع القيم للأطراف بالأرقام العربية (عرض)
                toDayEl.value = toEasternDigits(dayW).slice(0, dayEl.maxLength || 2);
                toMonthEl.value = toEasternDigits(monthW).slice(0, monthEl.maxLength || 2);
                toYearEl.value = toEasternDigits(nextYearW).slice(0, toYearEl.maxLength || 4);
            } else {
                toDayEl.value = "";
                toMonthEl.value = "";
                toYearEl.value = "";
            }
        }

        ['fromDay', 'fromMonth', 'fromYear'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', update);
        });

        // تحديث أولي عند تحميل الصفحة
        update();
    })();


    // ================================================================
    // === 8. خانة المعاينة (حروف فقط، حد أقصى 10) ===================
    // ================================================================
    const inspectionInput = document.getElementById('inspection');
    if (inspectionInput) {
        inspectionInput.addEventListener('input', function() {
            // نسمح فقط بحروف عربية/لاتينية ومسافات، ونحد الطول إلى 20 حرفاً (بما في ذلك المسافات)
            this.value = this.value.replace(/[^ء-يa-zA-Z\s]/g, '');
            if (this.value.length > 20) this.value = this.value.slice(0, 20);
        });
    }

    // ================================================================
    // === 9. منع الكتابة الزائدة في كل input =========================
    // ================================================================
    document.querySelectorAll('input[type="text"]:not(.recommendation-line)').forEach(input => {
        if (!input.hasAttribute('maxlength')) input.setAttribute('maxlength', '50');
    });
    // ================================================================
    // === 10. خانة المساحة: تنسيق + م² تلقائي =======================
    // ================================================================
    const areaEl = document.getElementById('area');

    if (areaEl) {
        // استرجاع القيمة المحفوظة لو موجودة
        const savedArea = localStorage.getItem('area');
        if (savedArea) areaEl.value = savedArea;

        areaEl.addEventListener('keydown', function(e) {
            // لو المستخدم ضغط على المسطرة
            if (e.key === ' ') {
                const {
                    selectionStart
                } = areaEl;
                const val = areaEl.value;

                // ناخد آخر جزء قبل الكيرسور
                const before = val.slice(0, selectionStart);
                const match = before.match(/(\d+)(?!.*\d)/); // آخر رقم مكتوب قبل الكيرسور

                if (match) {
                    const numEnd = match.index + match[0].length;

                    // لو الكيرسور فعلاً بعد الرقم مباشرة
                    if (numEnd === selectionStart) {
                        // نتأكد إن الرقم مش متبوع بـ م² أو م2 أصلاً
                        const afterPart = val.slice(numEnd);
                        if (!afterPart.trim().startsWith('م²') && !afterPart.trim().startsWith('م2')) {
                            e.preventDefault(); // نمنع المسافة الأصلية
                            // نضيف "م² " بدل المسافة
                            const newVal = val.slice(0, selectionStart) + 'م² ' + val.slice(selectionStart);
                            areaEl.value = newVal;

                            // نحرك الكيرسور بعد م² + المسافة
                            const newPos = selectionStart + 3; // "م² " = 3 حروف
                            areaEl.setSelectionRange(newPos, newPos);

                            // نحفظ في localStorage
                            localStorage.setItem('area', newVal);
                            return;
                        }
                    }
                }
            }
        });

        // حفظ أي تعديل عادي في localStorage
        areaEl.addEventListener('input', () => {
            localStorage.setItem('area', areaEl.value);
        });
    }

    // ===== زر إعادة التعيين: يمسح الحقول ويزيل بيانات localStorage =====
    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
        // متغير لتتبع حالة الزر
        let isClickedOnce = false;
        let resetTimeout;

        resetBtn.addEventListener('click', function() {
            // إذا لم تكن هذه هي النقرة الأولى
            if (!isClickedOnce) {
                // هذه هي النقرة الأولى
                isClickedOnce = true;
                const originalText = resetBtn.innerHTML; // حفظ النص الأصلي
                resetBtn.innerHTML = '🤔 متأكد؟ انقر مرة أخرى للحذف'; // تغيير النص للتأكيد
                resetBtn.style.backgroundColor = '#f9a825'; // تغيير اللون للتنبيه

                // إعداد مؤقت لإعادة الزر لحالته الطبيعية بعد 3 ثوانٍ
                resetTimeout = setTimeout(() => {
                    isClickedOnce = false;
                    resetBtn.innerHTML = originalText;
                    resetBtn.style.backgroundColor = ''; // إزالة اللون
                }, 3000);

                return; // إيقاف التنفيذ هنا وانتظار النقرة الثانية
            }

            // إذا كانت هذه هي النقرة الثانية (لأن isClickedOnce = true)
            clearTimeout(resetTimeout); // إلغاء المؤقت

            // --- هنا يبدأ كود المسح الفعلي ---
            // نمسح كل الحقول النصية و الـ textarea إلا اللي علامة optional أو readonly
            document.querySelectorAll('input[type="text"], textarea').forEach(el => {
                if (el.classList.contains('optional') || el.hasAttribute('readonly')) return;
                el.value = '';
            });

            // نمسح أي عناصر contenteditable (لو عندك)
            document.querySelectorAll('[contenteditable="true"]').forEach(el => el.innerText = '');

            // نمسح المفاتيح اللي استخدمتها في السكربت
            const keysToRemove = ['formData', 'area', 'floorsCount', 'recommendations'];
            keysToRemove.forEach(k => localStorage.removeItem(k));

            // نحدث الـ formData في الذاكرة (لو معرف)
            try {
                if (typeof formData !== 'undefined' && formData && typeof formData === 'object') {
                    Object.keys(formData).forEach(k => delete formData[k]);
                }
            } catch (e) { /* تجاهل إذا مش موجود */ }

            // رسالة للمستخدم
            const banner = document.getElementById('validationBanner');
            if (banner) {
                banner.textContent = '✅ تمت إعادة التعيين بنجاح.';
                banner.style.display = 'block';
                banner.style.color = 'green';
                banner.style.borderColor = 'green';
                setTimeout(() => {
                    banner.style.display = 'none';
                    banner.style.color = 'red'; // إعادة اللون الأصلي
                    banner.style.borderColor = 'red';
                }, 2500);
            }

            // إعادة الزر إلى حالته الأصلية فورًا بعد التنفيذ
            isClickedOnce = false;
            resetBtn.innerHTML = '🗑️ إعادة تعيين';
            resetBtn.style.backgroundColor = '';

            // اعادة تركيز خفيف على اول حقل
            const first = document.querySelector('input[type="text"]:not([readonly]):not(.optional), textarea');
            if (first) first.focus();
        });
    }

    // ================================================================
    // === نهاية السكريبت =============================================
    // ================================================================
});
(function handleDateFields() {
    const western = '0123456789';
    const eastern = '٠١٢٣٤٥٦٧٨٩';

    function toEasternDigits(str) {
        return String(str || '').replace(/[0-9]/g, d => eastern[Number(d)]);
    }

    function toWesternDigits(str) {
        return String(str || '').replace(/[\u0660-\u0669]/g, ch => western[eastern.indexOf(ch)]);
    }

    const dateIds = ['day', 'month', 'year', 'fromDay', 'fromMonth', 'fromYear', 'toDay', 'toMonth', 'toYear'];

    dateIds.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const isYear = /year$/i.test(id);
        const max = el.getAttribute('maxlength') ? parseInt(el.getAttribute('maxlength')) : (isYear ? 4 : 2);
        el.setAttribute('maxlength', String(max));

        // لو فيه قيمة موجودة من قبل نعرضها بالأرقام العربية
        if (el.value) {
            el.value = toEasternDigits(el.value).replace(/[^\u0660-\u0669]/g, '').slice(0, max);
        }

        // عند الكتابة: نحول الأرقام الغربية للعربية ونمنع أي محارف أخرى
        el.addEventListener('input', function() {
            let v = this.value || '';
            v = toEasternDigits(v);
            v = v.replace(/[^\u0660-\u0669]/g, ''); // احتفظ فقط بالأرقام العربية
            if (v.length > max) v = v.slice(0, max);
            this.value = v;
        });

        // عند اللصق: نعالج النص بحيث يدخل كأرقام عربية فقط
        el.addEventListener('paste', function(ev) {
            ev.preventDefault();
            const text = (ev.clipboardData || window.clipboardData).getData('text') || '';
            let v = toEasternDigits(text);
            v = v.replace(/[^\u0660-\u0669]/g, '').slice(0, max);
            // إدراج مكان التحديد الحالي
            const start = this.selectionStart || 0;
            const end = this.selectionEnd || 0;
            const before = this.value.slice(0, start);
            const after = this.value.slice(end);
            let newVal = (before + v + after).replace(/[^\u0660-\u0669]/g, '').slice(0, max);
            this.value = newVal;
            // إطلاق حدث input لالتقاط التغيير
            this.dispatchEvent(new Event('input', {
                bubbles: true
            }));
        });
    });

    // ===== دالة تحديث تاريخ "حتى" لكن تتعامل مع أرقام عربية =====
    function updateNextYearDate() {
        const dayEl = document.getElementById("fromDay");
        const monthEl = document.getElementById("fromMonth");
        const yearEl = document.getElementById("fromYear");
        const toDayEl = document.getElementById("toDay");
        const toMonthEl = document.getElementById("toMonth");
        const toYearEl = document.getElementById("toYear");

        if (!dayEl || !monthEl || !yearEl || !toDayEl || !toMonthEl || !toYearEl) return;

        const dayW = toWesternDigits(dayEl.value).trim();
        const monthW = toWesternDigits(monthEl.value).trim();
        const yearW = toWesternDigits(yearEl.value).trim();

        if (dayW && monthW && yearW && yearW.length === 4 && /^\d+$/.test(yearW)) {
            const nextYearW = String(parseInt(yearW, 10) + 1);
            toDayEl.value = toEasternDigits(dayW).slice(0, dayEl.maxLength || 2);
            toMonthEl.value = toEasternDigits(monthW).slice(0, monthEl.maxLength || 2);
            toYearEl.value = toEasternDigits(nextYearW).slice(0, toYearEl.maxLength || 4);
        } else {
            toDayEl.value = "";
            toMonthEl.value = "";
            toYearEl.value = "";
        }
    }

    // نربط المستمعين
    ['fromDay', 'fromMonth', 'fromYear'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', updateNextYearDate);
    });

    // تحديث أولي عند التحميل
    updateNextYearDate();
})();
// ===== ضبط تلقائي للـ maxlength بحيث الكتابة تتوقف عند نهاية الخط المنقط =====
(function clampFieldsToDots() {
    // الحقول اللي عايز نلزمها بالقص
    const fields = [
        'requestingAuthority', // الجهة الطالبة
        'address', // العنوان
        'businessActivity', // نشاط المنشأة
        'siteInfo', // بيانات الموقع
        'owner' // المالك/المسئول
    ];

    // دالة تحسب أقصى عدد حروف يعتمد على عرض العنصر
    function computeMaxChars(el) {
        const test = document.createElement('span');
        const style = window.getComputedStyle(el);
        test.style.font = style.font;
        test.style.visibility = 'hidden';
        test.textContent = 'م';
        document.body.appendChild(test);
        const charWidth = test.getBoundingClientRect().width || 8;
        document.body.removeChild(test);
        const paddingApprox = 12;
        const available = Math.max(0, el.clientWidth - paddingApprox);
        const max = Math.max(1, Math.floor(available / charWidth));
        return max * 2; // زيادة الحد مرتين بدل قصه
    }

    function applyClamp(el) {
        if (!el) return;
        // أعطِ العنصر كلاسات الـ CSS عشان يقطع بصرياً
        el.classList.add('clamped-input');

        // نحسب ونعيّن maxlength
        const max = computeMaxChars(el);
        el.setAttribute('maxlength', String(max));
        el.dataset._autoMax = String(max); // للمرجعية

        // نفسع القص أثناء الكتابة إذا المستخدم حاول يلصق أو يتجاوز
        el.addEventListener('input', function() {
            const m = parseInt(this.dataset._autoMax || this.getAttribute('maxlength') || '50', 10);
            if (this.value.length > m) {
                this.value = this.value.slice(0, m);
                // لمسة مرئية بسيطة: نبين فلاش على الحدود لو احتجت
                this.style.outline = '2px solid rgba(0,0,0,0.05)';
                setTimeout(() => this.style.outline = '', 260);
            }
        });
    }

    // تطبيق أولي على الحقول الموجودة
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) applyClamp(el);
    });

    // إعادة الحساب على تغيير حجم النافذة (مثلاً المستخدم يغيّر العرض)
    window.addEventListener('resize', () => {
        fields.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                const newMax = computeMaxChars(el);
                el.setAttribute('maxlength', String(newMax));
                el.dataset._autoMax = String(newMax);
                // لو القيمة أطول نقصها فورًا
                if (el.value.length > newMax) el.value = el.value.slice(0, newMax);
            }
        });
    });

})();

/* ===== قفل الحد الأعلى لليوم والشهر (يدعم الأرقام العربية والهندية) ===== */
(function() {
    function toWesternDigits(str) {
        const map = {
            '٠': '0',
            '١': '1',
            '٢': '2',
            '٣': '3',
            '٤': '4',
            '٥': '5',
            '٦': '6',
            '٧': '7',
            '٨': '8',
            '٩': '9'
        };
        return String(str || '').replace(/[٠-٩]/g, ch => map[ch]);
    }

    function toEasternDigits(str) {
        const eastern = '٠١٢٣٤٥٦٧٨٩';
        return String(str || '').replace(/\d/g, d => eastern[Number(d)]);
    }

    function clampAndDisplay(el, max) {
        if (!el) return;
        // ناخد القيمة كأرقام غربية وننضف غير الأرقام
        const raw = toWesternDigits(el.value || '').replace(/\D/g, '');
        if (raw === '') {
            el.value = '';
            return;
        }
        let n = parseInt(raw, 10);
        if (isNaN(n)) {
            el.value = '';
            return;
        }

        // لو المستخدم كتب صفر أو قيمة أقل من 1 نفضّل نخلي الحقل فارغ (مش نكتب 0)
        if (n < 1) {
            el.value = '';
            return;
        }

        if (n > max) {
            // لو أعلى من المسموح نعدله للمسموح
            n = max;
            // لمسة مرئية خفيفة لتنبيه المستخدم
            el.style.outline = '2px solid rgba(244,67,54,0.6)';
            setTimeout(() => el.style.outline = '', 600);
        }

        // نعرض الرقم بالأرقام العربية الهندية حفاظًا على مظهر الصفحة
        el.value = toEasternDigits(String(n));
    }

    function attachClamp(id, max) {
        const el = document.getElementById(id);
        if (!el) return;
        // عند الكتابة/اللصق/الإدخال نطبّق القاعدة
        el.addEventListener('input', function() {
            clampAndDisplay(el, max);
        });
        el.addEventListener('paste', function() {
            // بعد اللصق نطبّق — استخدام timeout لانتظار المتصفح يضع المحتوى
            setTimeout(() => clampAndDisplay(el, max), 0);
        });
        // لو الحقل له maxlength وخلص القيمة نترك سكربت التنقل السابق ينقل الفوكس
    }

    document.addEventListener('DOMContentLoaded', function() {
        // أيام: لا تزيد عن 31
        ['day', 'fromDay', 'toDay'].forEach(id => attachClamp(id, 31));
        // شهور: لا تزيد عن 12
        ['month', 'fromMonth', 'toMonth'].forEach(id => attachClamp(id, 12));
    });
})();
window.addEventListener('load', function() {
    setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
});
(function enableRecommendationLines() {
    // دالة قياس عرض نص بمعايير الخط الحالية
    function getTextWidth(text, inputEl) {
        const style = window.getComputedStyle(inputEl);
        // إعداد canvas واحد للقياس (أداء أفضل)
        if (!enableRecommendationLines._canvas) enableRecommendationLines._canvas = document.createElement('canvas');
        const ctx = enableRecommendationLines._canvas.getContext('2d');
        // بناء font string مشابه لعنصر الـ input
        const font = [
            style.fontStyle,
            style.fontVariant,
            style.fontWeight,
            style.fontSize,
            style.lineHeight ? '/' + style.lineHeight : '',
            style.fontFamily
        ].join(' ');
        ctx.font = font;
        return ctx.measureText(text).width;
    }

    // تعيد true لو النص بالكامل يطلع برا عرض العنصر
    function isOverflowing(text, el) {
        const paddingLeft = parseFloat(getComputedStyle(el).paddingLeft) || 0;
        const paddingRight = parseFloat(getComputedStyle(el).paddingRight) || 0;
        const available = el.clientWidth - paddingLeft - paddingRight - 4; // -4 بعض المساحة الفاصلة
        const w = getTextWidth(text, el);
        return w > available;
    }

    // تقسم النص: ترجع [fittingText, overflowText]
    function splitToFit(text, el) {
        // أسرع طريقة: binary search على طول النص
        let low = 0,
            high = text.length,
            best = 0;
        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            const part = text.slice(0, mid);
            if (isOverflowing(part, el)) {
                high = mid - 1;
            } else {
                best = mid;
                low = mid + 1;
            }
        }
        return [text.slice(0, best), text.slice(best)];
    }

    const inputs = Array.from(document.querySelectorAll('.recommendation-line'));
    if (!inputs.length) return;

    // عند الكتابة / اللصق في أي سطر نتعامل مع فيضان النص
    inputs.forEach((input, idx) => {
        // منع سلوك الإفتراضي لو عايز (اختياري)
        input.addEventListener('input', function(ev) {
            // اقرأ القيمة الحالية
            let value = this.value || '';
            // لو مش طالعة برا خلاص
            if (!isOverflowing(value, this)) return;

            // قسم النص
            const [fit, overflow] = splitToFit(value, this);
            // حط الجزء المناسب في الحالي
            this.value = fit;

            // حوّل overflow للسطر اللي بعده (لو موجود)
            let next = inputs[idx + 1];
            if (!next) {
                // لو مفيش سطر بعده، نقدر نضيف سطر جديد ديناميكياً لو تحب — حالياً نحتفظ بالزائد ونلغي الباقي
                // next = createNewRecommendationLine(); // لو عايز تفعيل الإضافة التلقائية
                // لو مش عايز تضيف، نحتفظ بالزائد داخل الحقل الحالي (اختياري)
                // this.value = fit + overflow.slice(0, 20); // مثال
                return;
            }

            // نضيف overflow في بداية قيمة السطر التالي ونعيد فحصه (يمكن أكثر من طول سطر)
            next.value = overflow + (next.value || '');

            // فوكس وموضع المؤشر في البداية من overflow length
            try {
                next.focus();
                // نضع الكيرسور بعد الجزء الملصوق
                next.setSelectionRange(overflow.length, overflow.length);
            } catch (e) { /* ignore */ }

            // ثم نطلق حدث input على السطر التالي لمعالجة أي overflow إضافي
            next.dispatchEvent(new Event('input', {
                bubbles: true
            }));
        });

        // التعامل مع اللصق: نريد نفس السلوك لكن بعد اللصق
        input.addEventListener('paste', function(ev) {
            // نؤجل المعالجة حتى يضع المتصفح النص
            setTimeout(() => {
                const value = this.value || '';
                if (isOverflowing(value, this)) {
                    this.dispatchEvent(new Event('input', {
                        bubbles: true
                    }));
                }
            }, 1);
        });
    });
})();


const {
    ipcRenderer
} = require('electron');

document.getElementById("savePdfBtn").addEventListener("click", async() => {
    const banner = document.getElementById('validationBanner');

    // 0. تحقق الحقول أولًا (تم تبسيط هذا الجزء ليستخدم الدالة العامة مباشرة)
    const ok = validateFormForPrint();
    if (!ok) {
        // validateFormForPrint() يعرض البانر ويضع الفوكس على أول حقل ناقص
        return;
    }


    // 1. جلب قيمة حقل المالك/المسئول وتنظيفها
    const ownerEl = document.getElementById('owner');
    let ownerName = (ownerEl && ownerEl.value) ? ownerEl.value.trim() : '';
    ownerName = ownerName.replace(/[^ء-يa-zA-Z0-9\s]/g, '');

    // UX: تعطيل زر الحفظ أثناء العملية ومنع نقرات متكررة
    const saveBtn = document.getElementById('savePdfBtn');
    const originalText = saveBtn ? saveBtn.textContent : '';
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'جارٍ الحفظ...';
    }

    let message = '';
    try {
        // 2. نرسل الاسم لعملية Electron الرئيسية (قد ترمي استثناء، لذلك في try/catch)
        const res = await ipcRenderer.invoke('save-pdf', ownerName);

        if (res && res.canceled) {
            message = res.error ? ("خطأ أثناء الحفظ: " + res.error) : "تم إلغاء الحفظ";
        } else if (res && res.filePath) {
            message = "✅ تم حفظ الشهادة كـ PDF في: " + res.filePath;
        } else {
            message = "تمت العملية (لا توجد معلومات ملف).";
        }
    } catch (err) {
        message = "حدث خطأ أثناء الحفظ: " + (err && err.message ? err.message : String(err));
    } finally {
        // إعادة تفعيل الزر والعودة للنص الأصلي
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = originalText;
        }
    }

    // 3. عرض النتيجة في البانر (الذي من الأفضل تعريفه محليًا كما فعلنا)
    if (banner) {
        banner.textContent = message;
        banner.style.display = 'block';
        banner.style.color = message.startsWith('✅') ? 'green' : 'red';
        banner.style.borderColor = message.startsWith('✅') ? 'green' : 'red';
        setTimeout(() => {
            banner.style.display = 'none';
            banner.style.color = 'red';
            banner.style.borderColor = 'red';
        }, 5000);
    }
});