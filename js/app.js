$(function () {
    const $form = $('#mandhi-form');
    const $formSection = $('#form-section');
    const $resultSection = $('#result-section');
    const $generalError = $('#general-error');
    const $submitBtn = $('#submit-btn');
    const $category = $('#category');
    const $portionSize = $('#portion_size');
    const $challengeBanner = $('#challenge-banner');

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const NAME_REGEX = /^[A-Za-z\s]{2,60}$/;
    const MOBILE_REGEX = /^[6-9]\d{9}$/;

    /**
     * Escape HTML entities before inserting user-supplied text into DOM.
     */
    function escapeHtml(value) {
        if (value === null || value === undefined) {
            return '';
        }
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    /**
     * Trigger horizontal shake animation on an invalid field.
     */
    function triggerShake($el) {
        if (!$el.length) {
            return;
        }
        $el.removeClass('shake');
        void $el[0].offsetWidth;
        $el.addClass('shake');
        setTimeout(function () {
            $el.removeClass('shake');
        }, 400);
    }

    /**
     * Display or clear an inline error for a specific field.
     */
    function setFieldError(fieldName, message) {
        const $errorEl = $('[data-error-for="' + fieldName + '"]');
        const $inputEl = $('[name="' + fieldName + '"]');

        if (message) {
            $errorEl.text(message);
            $inputEl.addClass('is-invalid');
            triggerShake($inputEl.first());
        } else {
            $errorEl.text('');
            $inputEl.removeClass('is-invalid');
        }
    }

    function clearAllErrors() {
        $('.error-text').text('');
        $('.is-invalid').removeClass('is-invalid');
        $generalError.prop('hidden', true).text('');
    }

    /**
     * Toggle challenge mode banner for Solo Speed Eater or Jumbo Challenge Platter.
     */
    function updateChallengeBanner() {
        const isChallenge =
            $category.val() === 'Solo Speed Eater' ||
            $portionSize.val() === 'Jumbo Challenge Platter';
        $challengeBanner.prop('hidden', !isChallenge);
    }

    /**
     * Validate all fields client-side before sending to PHP.
     */
    function validateForm() {
        clearAllErrors();
        let isValid = true;
        let firstInvalid = null;

        function fail(field, message) {
            setFieldError(field, message);
            isValid = false;
            if (!firstInvalid) {
                firstInvalid = $('[name="' + field + '"]').first();
            }
        }

        const fullName = $.trim($('#full_name').val());
        const email = $.trim($('#email').val());
        const mobile = $.trim($('#mobile').val());
        const ageGroup = $('#age_group').val();
        const city = $.trim($('#city').val());
        const category = $('#category').val();
        const mandhiType = $('#mandhi_type').val();
        const portionSize = $('#portion_size').val();
        const diningSlot = $('#dining_slot').val();
        const spiceLevel = $('input[name="spice_level"]:checked').val();
        const dietaryNotes = $.trim($('#dietary_notes').val());
        const rulesAgreed = $('#rules_agreed').is(':checked');

        if (!NAME_REGEX.test(fullName)) {
            fail('full_name', 'Enter a valid full name (2 to 60 letters).');
        }

        if (!EMAIL_REGEX.test(email)) {
            fail('email', 'Please enter a valid email address.');
        }

        if (!MOBILE_REGEX.test(mobile)) {
            fail('mobile', 'Mobile number must be 10 digits starting with 6, 7, 8, or 9.');
        }

        if (!ageGroup) {
            fail('age_group', 'Please select your age group.');
        }

        if (city.length < 2 || city.length > 80) {
            fail('city', 'Please enter your city or campus (2 to 80 characters).');
        }

        if (!category) {
            fail('category', 'Please select a participation category.');
        }

        if (!mandhiType) {
            fail('mandhi_type', 'Please choose a Mandhi variety.');
        }

        if (!portionSize) {
            fail('portion_size', 'Please select a portion size.');
        }

        if (!diningSlot) {
            fail('dining_slot', 'Please choose a dining slot.');
        }

        if (!spiceLevel) {
            fail('spice_level', 'Please select your preferred spice level.');
        }

        if (dietaryNotes.length > 250) {
            fail('dietary_notes', 'Dietary notes must be 250 characters or fewer.');
        }

        if (!rulesAgreed) {
            fail('rules_agreed', 'You must agree to the Mandhi Eating Event rules to register.');
        }

        if (!isValid && firstInvalid && firstInvalid.length) {
            firstInvalid.focus();
        }

        return isValid;
    }

    /**
     * Render formatted confirmation pass from the PHP JSON response.
     */
    function renderReceipt(response) {
        const d = response.data || {};
        $('#receipt-ref').text(response.reference || '--');
        $('#receipt-time').text(response.submittedAt || '--');

        const addonsHtml = (Array.isArray(d.addons) && d.addons.length > 0)
            ? '<div class="addon-pills">' + d.addons.map(function (item) {
                return '<span class="addon-pill">' + escapeHtml(item) + '</span>';
            }).join('') + '</div>'
            : '<span class="receipt-value">None selected</span>';

        const notesText = d.dietary_notes ? escapeHtml(d.dietary_notes) : 'No special notes';

        const html =
            '<div class="receipt-section">' +
                '<h3>Participant Information</h3>' +
                '<div class="receipt-grid">' +
                    '<div class="receipt-item">' +
                        '<span class="receipt-label">Full Name</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.full_name) + '</span>' +
                    '</div>' +
                    '<div class="receipt-item">' +
                        '<span class="receipt-label">Email Address</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.email) + '</span>' +
                    '</div>' +
                    '<div class="receipt-item">' +
                        '<span class="receipt-label">Mobile Number</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.mobile) + '</span>' +
                    '</div>' +
                    '<div class="receipt-item">' +
                        '<span class="receipt-label">Age Group</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.age_group) + ' Years</span>' +
                    '</div>' +
                    '<div class="receipt-item full-width">' +
                        '<span class="receipt-label">City / Campus</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.city) + '</span>' +
                    '</div>' +
                '</div>' +
            '</div>' +

            '<div class="receipt-section">' +
                '<h3>Mandhi Order &amp; Dining Slot</h3>' +
                '<div class="receipt-grid">' +
                    '<div class="receipt-item">' +
                        '<span class="receipt-label">Category</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.category) + '</span>' +
                    '</div>' +
                    '<div class="receipt-item">' +
                        '<span class="receipt-label">Mandhi Variety</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.mandhi_type) + '</span>' +
                    '</div>' +
                    '<div class="receipt-item">' +
                        '<span class="receipt-label">Portion Size</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.portion_size) + '</span>' +
                    '</div>' +
                    '<div class="receipt-item">' +
                        '<span class="receipt-label">Spice Level</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.spice_level) + '</span>' +
                    '</div>' +
                    '<div class="receipt-item full-width">' +
                        '<span class="receipt-label">Dining Slot</span>' +
                        '<span class="receipt-value">' + escapeHtml(d.dining_slot) + '</span>' +
                    '</div>' +
                    '<div class="receipt-item full-width">' +
                        '<span class="receipt-label">Add-ons &amp; Drinks</span>' +
                        addonsHtml +
                    '</div>' +
                    '<div class="receipt-item full-width">' +
                        '<span class="receipt-label">Dietary / Allergy Notes</span>' +
                        '<span class="receipt-value">' + notesText + '</span>' +
                    '</div>' +
                '</div>' +
            '</div>';

        $('#receipt-body').html(html);
        $formSection.prop('hidden', true);
        $resultSection.prop('hidden', false);
        $('html, body').animate({ scrollTop: 0 }, 250);
    }

    // Live character counter for dietary notes
    $('#dietary_notes').on('input', function () {
        $('#notes-count').text($(this).val().length);
    });

    // Clear inline error when user edits a field
    $form.on('input change', 'input, select, textarea', function () {
        const name = $(this).attr('name');
        if (name) {
            const cleanName = name.replace(/\[\]$/, '');
            setFieldError(cleanName, '');
        }
    });

    $category.on('change', updateChallengeBanner);
    $portionSize.on('change', updateChallengeBanner);

    // Submit form via jQuery AJAX to PHP backend
    $form.on('submit', function (e) {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        const originalBtnText = $submitBtn.text();
        $submitBtn.prop('disabled', true).text('Booking...');

        $.ajax({
            url: $form.attr('action'),
            type: 'POST',
            data: $form.serialize(),
            dataType: 'json'
        })
            .done(function (response) {
                if (response && response.success) {
                    renderReceipt(response);
                } else {
                    const errors = (response && response.errors) || {};
                    if (errors.general) {
                        $generalError.text(errors.general).prop('hidden', false);
                    }
                    $.each(errors, function (field, msg) {
                        if (field !== 'general') {
                            setFieldError(field, msg);
                        }
                    });
                }
            })
            .fail(function (xhr) {
                const resp = xhr.responseJSON;
                if (resp && resp.errors) {
                    if (resp.errors.general) {
                        $generalError.text(resp.errors.general).prop('hidden', false);
                    }
                    $.each(resp.errors, function (field, msg) {
                        if (field !== 'general') {
                            setFieldError(field, msg);
                        }
                    });
                } else {
                    $generalError
                        .text('Something went wrong while submitting your registration. Please try again.')
                        .prop('hidden', false);
                }
            })
            .always(function () {
                $submitBtn.prop('disabled', false).text(originalBtnText);
            });
    });

    // Clear form button
    $('#clear-btn').on('click', function () {
        $form[0].reset();
        $('#notes-count').text('0');
        clearAllErrors();
        updateChallengeBanner();
    });

    // Edit registration button (returns to form with entered values intact)
    $('#edit-btn').on('click', function () {
        $resultSection.prop('hidden', true);
        $formSection.prop('hidden', false);
        $('html, body').animate({ scrollTop: 0 }, 250);
    });

    // Print pass button
    $('#print-btn').on('click', function () {
        window.print();
    });

    // New registration button
    $('#new-btn').on('click', function () {
        $form[0].reset();
        $('#notes-count').text('0');
        clearAllErrors();
        updateChallengeBanner();
        $resultSection.prop('hidden', true);
        $formSection.prop('hidden', false);
        $('html, body').animate({ scrollTop: 0 }, 250);
    });
});
