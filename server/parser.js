/**
 * Analiza un array de logs de checkout y extrae métricas multidimensionales
 * para alimentar de forma dinámica el Dashboard de Checkout.
 * @param {Array} logs - El array de logs en formato JSON.
 * @returns {Object} - Las métricas agregadas estructuradas.
 */
export function parseCheckoutLogs(logs) {
    if (!Array.isArray(logs)) {
        throw new Error("El archivo de logs debe ser un array JSON válido.");
    }

    const totalLogs = logs.length;
    
    const severities = {};
    const events = {};
    const pods = {};
    const clusters = {};
    const namespaces = {};
    
    // Agrupación por Request ID
    const requests = {};
    
    // Métricas de cargas (Payload Breakdowns)
    const brands = {};
    const channels = {};
    const pageNames = {};
    const fulfillmentTypes = {};
    const countries = {};
    const productTypes = {};
    
    // Rankings de errores
    const skuCountsInRequests = {};
    const duplicateSkuKeys = {};
    const forbiddenOffers = {};
    const forbiddenSkus = {};
    
    // Series de tiempo (agrupado por minuto)
    const timeSeriesMinute = {};
    // Métricas por pod
    const podMetrics = {};

    logs.forEach(log => {
        const severity = log.severity || "UNKNOWN";
        severities[severity] = (severities[severity] || 0) + 1;
        
        // Resource labels
        const resource = log.resource || {};
        const labels = resource.labels || {};
        const podName = labels.pod_name || "unknown-pod";
        const clusterName = labels.cluster_name || "unknown-cluster";
        const namespaceName = labels.namespace_name || "unknown-namespace";
        
        pods[podName] = (pods[podName] || 0) + 1;
        clusters[clusterName] = (clusters[clusterName] || 0) + 1;
        namespaces[namespaceName] = (namespaces[namespaceName] || 0) + 1;
        
        // Time series por minuto
        const timestampStr = log.timestamp;
        let minuteKey = "unknown_time";
        if (timestampStr) {
            try {
                // Formato: 2026-06-06T14:43:57.253030232Z -> recortar a minuto
                minuteKey = timestampStr.substring(0, 16);
            } catch (e) {}
        }
        
        if (!timeSeriesMinute[minuteKey]) {
            timeSeriesMinute[minuteKey] = { total: 0, INFO: 0, WARNING: 0, ERROR: 0 };
        }
        timeSeriesMinute[minuteKey].total += 1;
        if (timeSeriesMinute[minuteKey][severity] !== undefined) {
            timeSeriesMinute[minuteKey][severity] += 1;
        } else {
            timeSeriesMinute[minuteKey][severity] = 1;
        }
        
        // Métricas por pod
        if (!podMetrics[podName]) {
            podMetrics[podName] = { total: 0, INFO: 0, WARNING: 0, ERROR: 0 };
        }
        podMetrics[podName].total += 1;
        if (podMetrics[podName][severity] !== undefined) {
            podMetrics[podName][severity] += 1;
        } else {
            podMetrics[podName][severity] = 1;
        }
        
        // Payload analysis
        const payloadWrapper = log.jsonPayload || {};
        const event = payloadWrapper.event;
        const requestId = payloadWrapper.requestId;
        
        if (event) {
            events[event] = (events[event] || 0) + 1;
        }
        
        if (requestId) {
            if (!requests[requestId]) {
                requests[requestId] = {
                    received: false,
                    warnings: [],
                    info: [],
                    timestamp: timestampStr,
                    pod: podName,
                    metadata: {}
                };
            }
            
            const logPayload = payloadWrapper.payload || {};
            
            if (event === "checkout.request.received") {
                requests[requestId].received = true;
                
                const eddItems = logPayload.edd || [];
                requests[requestId].metadata = {
                    brand: logPayload.brand,
                    channel: logPayload.channel,
                    pageName: logPayload.pageName,
                    fulfillmentType: logPayload.fulfillmentType,
                    zipCode: logPayload.zipCode,
                    country: logPayload.country,
                    edd_count: eddItems.length
                };
                
                // Agregaciones de payload
                const b = logPayload.brand || "UNKNOWN";
                brands[b] = (brands[b] || 0) + 1;
                
                const ch = logPayload.channel || "UNKNOWN";
                channels[ch] = (channels[ch] || 0) + 1;
                
                const pg = logPayload.pageName || "UNKNOWN";
                pageNames[pg] = (pageNames[pg] || 0) + 1;
                
                const ft = logPayload.fulfillmentType || "UNKNOWN";
                fulfillmentTypes[ft] = (fulfillmentTypes[ft] || 0) + 1;
                
                const cy = logPayload.country || "UNKNOWN";
                countries[cy] = (countries[cy] || 0) + 1;
                
                eddItems.forEach(item => {
                    const sku = item.sku;
                    const pType = item.productType;
                    if (sku) {
                        skuCountsInRequests[sku] = (skuCountsInRequests[sku] || 0) + 1;
                    }
                    if (pType) {
                        productTypes[pType] = (productTypes[pType] || 0) + 1;
                    }
                });
            } else if (severity === "WARNING" || severity === "ERROR") {
                requests[requestId].warnings.push({
                    event: event,
                    payload: logPayload,
                    timestamp: timestampStr
                });
                
                // Analizar alertas lógicas
                if (event === "validation.edd.duplicateSkuAndOfferId") {
                    const dupKey = logPayload.key;
                    if (dupKey) {
                        duplicateSkuKeys[dupKey] = (duplicateSkuKeys[dupKey] || 0) + 1;
                    }
                } else if (event === "validation.edd.offerIdForbidden") {
                    const offId = logPayload.offerId;
                    const skuId = logPayload.sku;
                    const prodType = logPayload.productType;
                    if (offId) {
                        const offerLabel = `Offer ${offId} (Type: ${prodType || 'unknown'})`;
                        forbiddenOffers[offerLabel] = (forbiddenOffers[offerLabel] || 0) + 1;
                    }
                    if (skuId) {
                        forbiddenSkus[skuId] = (forbiddenSkus[skuId] || 0) + 1;
                    }
                }
            } else {
                requests[requestId].info.push({
                    event: event,
                    payload: logPayload,
                    timestamp: timestampStr
                });
            }
        }
    });

    // Calcular estadísticas de transacciones (Request-level)
    const totalTrackedRequests = Object.keys(requests).length;
    const receivedRequests = Object.values(requests).filter(r => r.received);
    const receivedRequestsCount = receivedRequests.length;
    
    let checkoutRequestsWithWarnings = 0;
    let checkoutRequestsWithoutWarnings = 0;
    
    receivedRequests.forEach(r => {
        if (r.warnings.length > 0) {
            checkoutRequestsWithWarnings += 1;
        } else {
            checkoutRequestsWithoutWarnings += 1;
        }
    });
    
    const checkoutSuccessRate = receivedRequestsCount > 0 
        ? parseFloat(((checkoutRequestsWithoutWarnings / receivedRequestsCount) * 100).toFixed(2))
        : 0;
        
    // Generar muestras de trazas fallidas
    const requestSamples = [];
    let sampleCount = 0;
    const requestKeys = Object.keys(requests);
    for (let i = 0; i < requestKeys.length; i++) {
        const rid = requestKeys[i];
        const r = requests[rid];
        if (r.received && r.warnings.length > 0 && sampleCount < 20) {
            requestSamples.push({
                requestId: rid,
                timestamp: r.timestamp,
                pod: r.pod,
                metadata: r.metadata,
                warning_count: r.warnings.length,
                warnings: r.warnings.slice(0, 5) // top 5 warnings
            });
            sampleCount += 1;
        }
    }

    // Ordenar series de tiempo cronológicamente
    const sortedTimeSeries = {};
    Object.keys(timeSeriesMinute).sort().forEach(key => {
        sortedTimeSeries[key] = timeSeriesMinute[key];
    });

    // Helper para ordenar y recortar diccionarios
    const getTopRankings = (obj, limit = 15) => {
        return Object.fromEntries(
            Object.entries(obj)
                .sort(([, a], [, b]) => b - a)
                .slice(0, limit)
        );
    };

    return {
        summary: {
            total_logs: totalLogs,
            total_tracked_requests_in_log: totalTrackedRequests,
            checkout_requests_received: receivedRequestsCount,
            checkout_requests_with_warnings: checkoutRequestsWithWarnings,
            checkout_requests_without_warnings: checkoutRequestsWithoutWarnings,
            checkout_success_rate_percentage: checkoutSuccessRate,
            clusters: clusters,
            namespaces: namespaces
        },
        severities: severities,
        events: events,
        pods: pods,
        pod_metrics: podMetrics,
        payload_breakdowns: {
            brands: brands,
            channels: channels,
            page_names: pageNames,
            fulfillment_types: fulfillmentTypes,
            countries: countries,
            product_types: productTypes
        },
        error_rankings: {
            top_duplicate_sku_keys: getTopRankings(duplicateSkuKeys),
            top_forbidden_offers: getTopRankings(forbiddenOffers),
            top_forbidden_skus: getTopRankings(forbiddenSkus),
            top_sku_requested: getTopRankings(skuCountsInRequests)
        },
        time_series_minute: sortedTimeSeries,
        sample_requests_with_issues: requestSamples
    };
}
