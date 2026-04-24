(function ($, window) {
    "use strict";
    let shipmentCache = [];

    function formatTimelineForForm(items) {
        return (items || []).map(function (item) {
            return item.label + ' | ' + item.date + ' | ' + (item.complete ? 'complete' : 'pending');
        }).join('\n');
    }

    function fillShipmentForm(shipment) {
        $('#shipmentFormMode').val('edit');
        $('#shipmentFormTitle').text('Edit shipment');
        $('#shipmentTracking').val(shipment.trackingNumber).prop('readonly', true);
        $('#shipmentStatus').val(shipment.status);
        $('#shipmentService').val(shipment.service);
        $('#shipmentOrigin').val(shipment.origin);
        $('#shipmentDestination').val(shipment.destination);
        $('#shipmentEta').val(shipment.eta);
        $('#shipmentLocation').val(shipment.lastLocation);
        $('#shipmentPieces').val(shipment.pieces);
        $('#shipmentWeight').val(shipment.weight);
        $('#shipmentReference').val(shipment.reference);
        $('#shipmentUpdate').val(shipment.lastUpdate);
        $('#shipmentTimeline').val(formatTimelineForForm(shipment.timeline));
        $('#documentTracking').val(shipment.trackingNumber);
        renderShipmentDocuments(shipment);
    }

    function resetShipmentForm() {
        $('#shipmentForm')[0].reset();
        $('#shipmentTracking').prop('readonly', false);
        $('#shipmentFormMode').val('create');
        $('#shipmentFormTitle').text('Add or update shipment');
        $('#documentTracking').val('');
        $('#documentUploadFeedback').html('');
        $('#shipmentDocumentsList').html('<p class="text-muted mb-0">Select a shipment to manage documents.</p>');
    }

    function renderShipmentDocuments(shipment) {
        const documents = Array.isArray(shipment.documents) ? shipment.documents : [];
        if (!documents.length) {
            $('#shipmentDocumentsList').html('<p class="text-muted mb-0">No documents uploaded yet.</p>');
            return;
        }

        $('#shipmentDocumentsList').html(documents.map(function (document) {
            return '<a class="tracking-doc-link" href="' + document.path + '" target="_blank" rel="noopener">' +
                '<i class="fa fa-file-alt me-2"></i>' + document.name +
                '<span class="doc-meta">' + document.uploadedAt + '</span>' +
            '</a>';
        }).join(''));
    }

    async function requireSession() {
        try {
            const session = await window.LogisticsData.getSession();
            if (session && session.authenticated) {
                $('#loginPanel').addClass('d-none');
                $('#dashboardPanel').removeClass('d-none');
                $('#sessionUser').text(session.username);
                await renderDashboard();
                return;
            }
        } catch (error) {
            $('#loginFeedback').html('<div class="alert alert-danger mb-0">' + error.message + '</div>');
        }

        $('#loginPanel').removeClass('d-none');
        $('#dashboardPanel').addClass('d-none');
    }

    async function renderShipments() {
        shipmentCache = await window.LogisticsData.getShipments();
        const rows = shipmentCache.map(function (shipment) {
            return (
                '<tr>' +
                    '<td><strong>' + shipment.trackingNumber + '</strong></td>' +
                    '<td>' + shipment.status + '</td>' +
                    '<td>' + shipment.service + '</td>' +
                    '<td>' + shipment.origin + '</td>' +
                    '<td>' + shipment.destination + '</td>' +
                    '<td>' + shipment.eta + '</td>' +
                    '<td>' + ((shipment.documents || []).length) + '</td>' +
                    '<td class="text-nowrap">' +
                        '<button class="btn btn-sm btn-outline-primary me-2 shipment-edit-btn" data-tracking="' + shipment.trackingNumber + '">Edit</button>' +
                        '<button class="btn btn-sm btn-outline-danger shipment-delete-btn" data-tracking="' + shipment.trackingNumber + '">Delete</button>' +
                    '</td>' +
                '</tr>'
            );
        }).join('');

        $('#shipmentsTableBody').html(rows || '<tr><td colspan="8">No shipments found.</td></tr>');
        $('#shipmentCount').text(shipmentCache.length);
    }

    async function renderQuotes() {
        const quotes = await window.LogisticsData.getQuoteRequests();
        const rows = quotes.map(function (quote) {
            return (
                '<tr>' +
                    '<td><strong>' + quote.id + '</strong></td>' +
                    '<td>' + quote.name + '</td>' +
                    '<td>' + quote.freightType + '</td>' +
                    '<td>' + quote.origin + ' to ' + quote.destination + '</td>' +
                    '<td>' + quote.createdAt + '</td>' +
                    '<td><button class="btn btn-sm btn-outline-danger quote-delete-btn" data-id="' + quote.id + '">Delete</button></td>' +
                '</tr>'
            );
        }).join('');

        $('#quotesTableBody').html(rows || '<tr><td colspan="6">No quote requests yet.</td></tr>');
        $('#quoteCount').text(quotes.length);
    }

    async function renderMessages() {
        const messages = await window.LogisticsData.getMessages();
        const rows = messages.map(function (message) {
            return (
                '<tr>' +
                    '<td><strong>' + message.id + '</strong></td>' +
                    '<td>' + message.name + '</td>' +
                    '<td>' + message.subject + '</td>' +
                    '<td>' + message.email + '</td>' +
                    '<td>' + message.createdAt + '</td>' +
                    '<td><button class="btn btn-sm btn-outline-danger message-delete-btn" data-id="' + message.id + '">Delete</button></td>' +
                '</tr>'
            );
        }).join('');

        $('#messagesTableBody').html(rows || '<tr><td colspan="6">No messages yet.</td></tr>');
        $('#messageCount').text(messages.length);
    }

    async function renderDashboard() {
        await Promise.all([
            renderShipments(),
            renderQuotes(),
            renderMessages()
        ]);
    }

    $('#adminLoginForm').on('submit', async function (event) {
        event.preventDefault();

        const username = $('#adminUsername').val().trim();
        const password = $('#adminPassword').val().trim();

        try {
            await window.LogisticsData.login(username, password);
            $('#loginFeedback').html('<div class="alert alert-success mb-0">Login successful.</div>');
            await requireSession();
        } catch (error) {
            $('#loginFeedback').html('<div class="alert alert-danger mb-0">' + error.message + '</div>');
        }
    });

    $('#adminLogout').on('click', async function () {
        try {
            await window.LogisticsData.logout();
        } finally {
            $('#loginPanel').removeClass('d-none');
            $('#dashboardPanel').addClass('d-none');
            $('#adminLoginForm')[0].reset();
            $('#loginFeedback').html('');
            $('#shipmentFeedback').html('');
        }
    });

    $('#shipmentForm').on('submit', async function (event) {
        event.preventDefault();
        const form = this;

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const timeline = window.LogisticsData.normalizeTimeline($('#shipmentTimeline').val());
        const payload = {
            trackingNumber: $('#shipmentTracking').val(),
            status: $('#shipmentStatus').val(),
            service: $('#shipmentService').val(),
            origin: $('#shipmentOrigin').val(),
            destination: $('#shipmentDestination').val(),
            eta: $('#shipmentEta').val(),
            lastLocation: $('#shipmentLocation').val(),
            lastUpdate: $('#shipmentUpdate').val(),
            pieces: $('#shipmentPieces').val(),
            weight: $('#shipmentWeight').val(),
            reference: $('#shipmentReference').val(),
            timeline: timeline
        };

        try {
            await window.LogisticsData.upsertShipment(payload);
            $('#shipmentFeedback').html('<div class="alert alert-success mb-0">Shipment saved successfully.</div>');
            resetShipmentForm();
            $('#documentTracking').val(payload.trackingNumber.trim().toUpperCase());
            await renderShipments();
        } catch (error) {
            $('#shipmentFeedback').html('<div class="alert alert-danger mb-0">' + error.message + '</div>');
        }
    });

    $('#shipmentFormReset').on('click', function () {
        $('#shipmentFeedback').html('');
        resetShipmentForm();
    });

    $(document).on('click', '.shipment-edit-btn', function () {
        const tracking = $(this).data('tracking');
        const shipment = shipmentCache.find(function (item) {
            return item.trackingNumber === tracking;
        });

        if (shipment) {
            fillShipmentForm(shipment);
            $('#shipmentFeedback').html('');
        }
    });

    $(document).on('click', '.shipment-delete-btn', async function () {
        const tracking = $(this).data('tracking');
        if (!window.confirm('Delete shipment ' + tracking + '?')) {
            return;
        }

        try {
            await window.LogisticsData.deleteShipment(tracking);
            $('#shipmentFeedback').html('<div class="alert alert-success mb-0">Shipment deleted successfully.</div>');
            resetShipmentForm();
            await renderShipments();
        } catch (error) {
            $('#shipmentFeedback').html('<div class="alert alert-danger mb-0">' + error.message + '</div>');
        }
    });

    $(document).on('click', '.quote-delete-btn', async function () {
        const id = $(this).data('id');
        if (!window.confirm('Delete quote request ' + id + '?')) {
            return;
        }

        try {
            await window.LogisticsData.deleteQuoteRequest(id);
            $('#shipmentFeedback').html('<div class="alert alert-success mb-0">Quote request deleted successfully.</div>');
            await renderQuotes();
        } catch (error) {
            $('#shipmentFeedback').html('<div class="alert alert-danger mb-0">' + error.message + '</div>');
        }
    });

    $(document).on('click', '.message-delete-btn', async function () {
        const id = $(this).data('id');
        if (!window.confirm('Delete message ' + id + '?')) {
            return;
        }

        try {
            await window.LogisticsData.deleteMessage(id);
            $('#shipmentFeedback').html('<div class="alert alert-success mb-0">Message deleted successfully.</div>');
            await renderMessages();
        } catch (error) {
            $('#shipmentFeedback').html('<div class="alert alert-danger mb-0">' + error.message + '</div>');
        }
    });

    $('#documentUploadForm').on('submit', async function (event) {
        event.preventDefault();

        const trackingNumber = $('#documentTracking').val().trim().toUpperCase();
        const fileInput = $('#shipmentDocument')[0];
        const file = fileInput.files[0];

        if (!trackingNumber) {
            $('#documentUploadFeedback').html('<div class="alert alert-warning mb-0">Save or select a shipment before uploading documents.</div>');
            return;
        }

        if (!file) {
            $('#documentUploadFeedback').html('<div class="alert alert-warning mb-0">Choose a file to upload.</div>');
            return;
        }

        try {
            await window.LogisticsData.uploadShipmentDocument(trackingNumber, file);
            $('#documentUploadFeedback').html('<div class="alert alert-success mb-0">Document uploaded successfully.</div>');
            $('#documentUploadForm')[0].reset();
            await renderShipments();

            const updatedShipment = shipmentCache.find(function (item) {
                return item.trackingNumber === trackingNumber;
            });
            if (updatedShipment) {
                renderShipmentDocuments(updatedShipment);
            }
        } catch (error) {
            $('#documentUploadFeedback').html('<div class="alert alert-danger mb-0">' + error.message + '</div>');
        }
    });

    $(function () {
        resetShipmentForm();
        requireSession();
    });
})(jQuery, window);
