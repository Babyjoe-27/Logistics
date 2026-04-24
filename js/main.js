(function ($) {
    "use strict";

    function spinner() {
        setTimeout(function () {
            if ($('#spinner').length > 0) {
                $('#spinner').removeClass('show');
            }
        }, 1);
    }
    spinner();

    new WOW().init();

    $(window).scroll(function () {
        if ($(this).scrollTop() > 300) {
            $('.sticky-top').css('top', '0px');
        } else {
            $('.sticky-top').css('top', '-100px');
        }
    });

    const $dropdown = $(".dropdown");
    const $dropdownToggle = $(".dropdown-toggle");
    const $dropdownMenu = $(".dropdown-menu");
    const showClass = "show";

    $(window).on("load resize", function () {
        if (this.matchMedia("(min-width: 992px)").matches) {
            $dropdown.hover(
                function () {
                    const $this = $(this);
                    $this.addClass(showClass);
                    $this.find($dropdownToggle).attr("aria-expanded", "true");
                    $this.find($dropdownMenu).addClass(showClass);
                },
                function () {
                    const $this = $(this);
                    $this.removeClass(showClass);
                    $this.find($dropdownToggle).attr("aria-expanded", "false");
                    $this.find($dropdownMenu).removeClass(showClass);
                }
            );
        } else {
            $dropdown.off("mouseenter mouseleave");
        }
    });

    $(window).scroll(function () {
        if ($(this).scrollTop() > 300) {
            $('.back-to-top').fadeIn('slow');
        } else {
            $('.back-to-top').fadeOut('slow');
        }
    });

    $('.back-to-top').click(function () {
        $('html, body').animate({ scrollTop: 0 }, 1500, 'easeInOutExpo');
        return false;
    });

    $('[data-toggle="counter-up"]').counterUp({
        delay: 10,
        time: 2000
    });

    $(".header-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 1200,
        items: 1,
        dots: false,
        loop: true,
        nav: true,
        navText: [
            '<i class="bi bi-chevron-left"></i>',
            '<i class="bi bi-chevron-right"></i>'
        ]
    });

    $(".testimonial-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 1000,
        center: true,
        dots: true,
        loop: true,
        responsive: {
            0: {
                items: 1
            },
            768: {
                items: 2
            },
            992: {
                items: 3
            }
        }
    });

    function renderTimeline(items) {
        return items.map(function (item) {
            return (
                '<div class="tracking-step' + (item.complete ? ' complete' : '') + '">' +
                    '<span class="tracking-step-dot"></span>' +
                    '<div>' +
                        '<h6>' + item.label + '</h6>' +
                        '<p>' + item.date + '</p>' +
                    '</div>' +
                '</div>'
            );
        }).join('');
    }

    function renderShipmentResult(code, shipment) {
        const documents = Array.isArray(shipment.documents) ? shipment.documents : [];
        const documentsMarkup = documents.length
            ? (
                '<div class="tracking-documents-card mt-4">' +
                    '<h5 class="mb-3">Documents</h5>' +
                    documents.map(function (document) {
                        return '<a class="tracking-doc-link" href="' + document.path + '" target="_blank" rel="noopener">' +
                            '<i class="fa fa-file-alt me-2"></i>' + document.name +
                        '</a>';
                    }).join('') +
                '</div>'
            )
            : '';

        return (
            '<div class="tracking-result-card">' +
                '<div class="tracking-result-header">' +
                    '<div>' +
                        '<p class="tracking-label mb-2">Tracking Number</p>' +
                        '<h3 class="mb-0">' + code + '</h3>' +
                    '</div>' +
                    '<span class="tracking-status-badge ' + shipment.badgeClass + '">' + shipment.status + '</span>' +
                '</div>' +
                '<div class="row g-4 mt-1">' +
                    '<div class="col-lg-5">' +
                        '<div class="tracking-summary-card">' +
                            '<h5 class="mb-3">Shipment Summary</h5>' +
                            '<ul class="tracking-summary-list">' +
                                '<li><strong>Service:</strong> ' + shipment.service + '</li>' +
                                '<li><strong>Origin:</strong> ' + shipment.origin + '</li>' +
                                '<li><strong>Destination:</strong> ' + shipment.destination + '</li>' +
                                '<li><strong>Latest Location:</strong> ' + shipment.lastLocation + '</li>' +
                                '<li><strong>Estimated Arrival:</strong> ' + shipment.eta + '</li>' +
                                '<li><strong>Pieces:</strong> ' + shipment.pieces + '</li>' +
                                '<li><strong>Weight:</strong> ' + shipment.weight + '</li>' +
                                '<li><strong>Reference:</strong> ' + shipment.reference + '</li>' +
                            '</ul>' +
                            '<div class="tracking-update-note">' + shipment.lastUpdate + '</div>' +
                            documentsMarkup +
                        '</div>' +
                    '</div>' +
                    '<div class="col-lg-7">' +
                        '<div class="tracking-timeline-card">' +
                            '<h5 class="mb-3">Milestone Timeline</h5>' +
                            renderTimeline(shipment.timeline) +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>'
        );
    }

    function renderTrackingError(code) {
        return (
            '<div class="tracking-result-card tracking-error-card">' +
                '<h4 class="mb-3">Tracking number not found</h4>' +
                '<p class="mb-0">We could not find a shipment for <strong>' + code + '</strong>. Try one of the sample numbers or contact dispatch for help.</p>' +
            '</div>'
        );
    }

    async function runTrackingLookup(code, resultSelector) {
        const normalizedCode = $.trim(code).toUpperCase();
        const $result = $(resultSelector);

        if (!normalizedCode) {
            $result.html(renderTrackingError("that entry"));
            return;
        }

        try {
            const shipment = await window.LogisticsData.findShipment(normalizedCode);
            $result.html(renderShipmentResult(normalizedCode, shipment));
        } catch (error) {
            $result.html(renderTrackingError(normalizedCode));
        }
    }

    $('.tracking-form').on('submit', async function (event) {
        event.preventDefault();
        const $form = $(this);
        const trackingNumber = $form.find('[name="trackingNumber"]').val();
        const resultSelector = $form.data('results');
        await runTrackingLookup(trackingNumber, resultSelector);
    });

    $('.sample-code').on('click', async function () {
        const code = $(this).text().trim();
        const $form = $('.tracking-form').first();
        $form.find('[name="trackingNumber"]').val(code);
        await runTrackingLookup(code, $form.data('results'));
    });

    $('.sample-track-btn').on('click', async function () {
        const code = $(this).data('code');
        const resultSelector = $('.tracking-form').first().data('results');
        $('.tracker-input, [name="trackingNumber"]').val(code);
        await runTrackingLookup(code, resultSelector);
    });

    const urlParams = new URLSearchParams(window.location.search);
    const initialTracking = urlParams.get('tracking');
    $(async function () {
        if (initialTracking && $('.tracking-form').length) {
            $('.tracking-form').first().find('[name="trackingNumber"]').val(initialTracking);
            await runTrackingLookup(initialTracking, $('.tracking-form').first().data('results'));
        } else if ($('#trackingPageResult').length) {
            await runTrackingLookup('NYC230145', '#trackingPageResult');
        }
    });

    $('#contactForm').on('submit', async function (event) {
        event.preventDefault();

        const form = this;
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const name = $('#name').val().trim();
        const subject = $('#subject').val().trim();

        try {
            await window.LogisticsData.addMessage({
                name: name,
                email: $('#email').val().trim(),
                subject: subject,
                message: $('#message').val().trim()
            });

            $('#contactFormMessage').html(
                '<div class="alert alert-success mb-0" role="alert">Thank you, ' + name + '. Your message about <strong>' + subject + '</strong> has been recorded. Our team will get back to you shortly.</div>'
            );

            form.reset();
        } catch (error) {
            $('#contactFormMessage').html(
                '<div class="alert alert-danger mb-0" role="alert">' + error.message + '</div>'
            );
        }
    });

    $('#quoteRequestForm').on('submit', async function (event) {
        event.preventDefault();

        const form = this;
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        try {
            await window.LogisticsData.addQuoteRequest({
                name: $('#quoteName').val().trim(),
                email: $('#quoteEmail').val().trim(),
                phone: $('#quotePhone').val().trim(),
                freightType: $('#quoteFreight').val(),
                origin: $('#quoteOrigin').val().trim(),
                destination: $('#quoteDestination').val().trim(),
                weight: $('#quoteWeight').val().trim(),
                details: $('#quoteDetails').val().trim()
            });

            $('#quoteFormMessage').html(
                '<div class="alert alert-success mb-0" role="alert">Your quote request has been submitted successfully. The admin dashboard now includes this request.</div>'
            );

            form.reset();
        } catch (error) {
            $('#quoteFormMessage').html(
                '<div class="alert alert-danger mb-0" role="alert">' + error.message + '</div>'
            );
        }
    });
})(jQuery);
