(function (window) {
    "use strict";

    async function request(path, options) {
        const isFormData = options && options.body instanceof FormData;
        const headers = isFormData ? {} : { "Content-Type": "application/json" };
        let response;

        try {
            response = await fetch(path, {
                credentials: "same-origin",
                headers: headers,
                ...options
            });
        } catch (error) {
            if (window.location.protocol === "file:") {
                throw new Error("This backend must be opened through a PHP server, not directly from files.");
            }

            throw new Error("Unable to reach the backend. Make sure the site is deployed on a PHP-enabled server and the API files are accessible.");
        }

        const payload = await response.json().catch(function () {
            return { success: false, message: "Invalid server response." };
        });

        if (!response.ok || payload.success === false) {
            throw new Error(payload.message || "Request failed.");
        }

        return payload.data;
    }

    function serializeShipment(payload) {
        return {
            trackingNumber: payload.trackingNumber.trim().toUpperCase(),
            status: payload.status,
            service: payload.service,
            origin: payload.origin,
            destination: payload.destination,
            eta: payload.eta,
            lastLocation: payload.lastLocation,
            lastUpdate: payload.lastUpdate,
            pieces: payload.pieces,
            weight: payload.weight,
            reference: payload.reference,
            timeline: payload.timeline
        };
    }

    function normalizeTimeline(timelineText) {
        return timelineText.split("\n").map(function (line) {
            return line.trim();
        }).filter(Boolean).map(function (line, index) {
            const parts = line.split("|");
            return {
                label: (parts[0] || "Update").trim(),
                date: (parts[1] || "").trim(),
                complete: ((parts[2] || "").trim().toLowerCase() || (index < 3 ? "complete" : "pending")) !== "pending"
            };
        });
    }

    window.LogisticsData = {
        getShipments: function () {
            return request("api/shipments.php");
        },
        findShipment: function (trackingNumber) {
            const normalized = (trackingNumber || "").trim().toUpperCase();
            return request("api/shipments.php?tracking=" + encodeURIComponent(normalized));
        },
        normalizeTimeline: normalizeTimeline,
        upsertShipment: function (payload) {
            return request("api/shipments.php", {
                method: "POST",
                body: JSON.stringify(serializeShipment(payload))
            });
        },
        deleteShipment: function (trackingNumber) {
            return request("api/shipments.php?tracking=" + encodeURIComponent((trackingNumber || "").trim().toUpperCase()), {
                method: "DELETE"
            });
        },
        uploadShipmentDocument: function (trackingNumber, file) {
            const formData = new FormData();
            formData.append("trackingNumber", (trackingNumber || "").trim().toUpperCase());
            formData.append("document", file);

            return request("api/upload.php", {
                method: "POST",
                body: formData
            });
        },
        getQuoteRequests: function () {
            return request("api/quotes.php");
        },
        deleteQuoteRequest: function (id) {
            return request("api/quotes.php?id=" + encodeURIComponent(id || ""), {
                method: "DELETE"
            });
        },
        addQuoteRequest: function (payload) {
            return request("api/quotes.php", {
                method: "POST",
                body: JSON.stringify(payload)
            });
        },
        getMessages: function () {
            return request("api/messages.php");
        },
        deleteMessage: function (id) {
            return request("api/messages.php?id=" + encodeURIComponent(id || ""), {
                method: "DELETE"
            });
        },
        addMessage: function (payload) {
            return request("api/messages.php", {
                method: "POST",
                body: JSON.stringify(payload)
            });
        },
        login: function (username, password) {
            return request("api/session.php", {
                method: "POST",
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });
        },
        logout: function () {
            return request("api/session.php", {
                method: "DELETE"
            });
        },
        getSession: function () {
            return request("api/session.php");
        }
    };
})(window);
