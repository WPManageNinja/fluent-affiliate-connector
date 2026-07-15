// Frontend Javascript
document.addEventListener('DOMContentLoaded', function () {
    const fluentAff = {
        vars: window.fluent_aff_connect || {},
        exist_var: null,
        valuePrefix: 'fac_',
        saveData(name, value = '') {
            if (!value) {
                // delete the value if it's empty
                localStorage.removeItem(this.valuePrefix + name);
            }

            let validity = this.vars.duration_days || 30;
            let JSONValue = JSON.stringify({
                value: value,
                expires: new Date().getTime() + validity * 24 * 60 * 60 * 1000
            });

            localStorage.setItem(this.valuePrefix + name, JSONValue);
        },
        getData(name) {
            let item = localStorage.getItem(this.valuePrefix + name);
            if (!item) {
                return null; // item not found
            }

            try {
                let parsedItem = JSON.parse(item);
                if (parsedItem.expires && new Date().getTime() > parsedItem.expires) {
                    // item has expired
                    localStorage.removeItem(this.valuePrefix + name);
                    return null;
                }
                return parsedItem.value; // return the value if it hasn't expired
            } catch (e) {
                return null; // return null if parsing fails
            }
        },
        getQueryParams() {
            const params = new URLSearchParams(window.location.search);
            const result = {};
            for (const [key, value] of params) {
                result[key] = value;
            }
            return result;
        },

        boot() {
            this.exist_var = this.getData('connect');
            this.maybeStoreReferUrl();
            this.init();
            if (this.exist_var) {
                this.replaceUrls(this.exist_var);
            }
        },

        isExternalReferrer() {
            if (!document.referrer) {
                return false;
            }

            try {
                return new URL(document.referrer).host !== window.location.host;
            } catch (e) {
                return false;
            }
        },

        maybeStoreReferUrl() {
            if (!this.vars.send_refer_url) {
                return;
            }

            // only the first external referrer counts, once the visitor is
            // browsing the site document.referrer is an internal page
            if (this.exist_var && this.exist_var.refer_url) {
                return;
            }

            if (!this.isExternalReferrer()) {
                return;
            }

            this.exist_var = Object.assign({}, this.exist_var || {}, {
                refer_url: document.referrer
            });

            this.saveData('connect', this.exist_var);
        },

        maybeStoreOtherParams(params) {
            let autoParams = this.vars.auto_params || [];
            if (!params || !autoParams.length) {
                return; // no parameters to store
            }
            // filter params to only include autoParams
            let storeParams = Object.fromEntries(
                Object.entries(params).filter(([key]) => autoParams.includes(key))
            );

            if (storeParams && Object.keys(storeParams).length === 0) {
                return; // no parameters to store
            }

            // merge into the existing data, the affiliate attribution
            // (__aff_id__ / visit_id) must survive a utm-only visit
            let merged = Object.assign({}, this.exist_var || {}, storeParams);

            this.saveData('connect', merged);
            this.replaceUrls(merged);
        },

        init() {
            const affParam = this.vars.aff_param;
            if (!affParam) {
                return;
            }

            if (this.exist_var && this.exist_var.__aff_id__ && !this.vars.credit_last) {
                return;
            }

            let searchParams = this.getQueryParams();

            if (!searchParams || !searchParams[affParam]) {

                this.maybeStoreOtherParams(searchParams);

                return; // not an affiliate link
            }

            if (this.exist_var) {
                if (this.exist_var.__aff_id__ == searchParams[affParam]) {
                    return; // already credited with this affiliate ID
                }
            }

            let acceptedParams = this.vars.other_params || [];
            acceptedParams.push(affParam); // ensure the affiliate parameter is included

            // filter searchParams to only include accepted parameters
            searchParams = Object.fromEntries(
                Object.entries(searchParams).filter(([key]) => acceptedParams.includes(key))
            );

            let url = window.location.href;

            // Remove the searchParams from the URL
            if (searchParams) {
                const urlObj = new URL(url);
                for (const key of Object.keys(searchParams)) {
                    urlObj.searchParams.delete(key);
                }
                url = urlObj.toString();
            }

            let dataToSend = {
                referrer: document.referrer,
                url: url,
                __aff_id__: searchParams[affParam],
                ...searchParams
            };

            // Remove the affiliate parameter from dataToSend
            delete dataToSend[affParam];

            let requestUrl = this.vars.request_url + '&sign=' + (new Date().getTime());

            var that = this;

            // send an ajax request to the server as json payload parameter
            const xhr = new XMLHttpRequest();
            xhr.open('POST', requestUrl, true);
            xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');

            // Handle the response
            xhr.onload = function () {
                if (xhr.status >= 200 && xhr.status < 300) {
                    // Success: Parse and use the response
                    const response = xhr.responseText; // Raw response
                    try {
                        const jsonResponse = JSON.parse(response); // Parse JSON if server returns JSON
                        if (jsonResponse && jsonResponse.response && jsonResponse.response.__aff_id__) {
                            let payload = jsonResponse.response;

                            // refer_url is tracked client side, the server
                            // response does not carry it back
                            if (that.exist_var && that.exist_var.refer_url) {
                                payload.refer_url = that.exist_var.refer_url;
                            }

                            that.exist_var = payload;
                            that.saveData('connect', payload);
                            that.replaceUrls(payload);
                        }
                    } catch (e) {

                    }
                }
            };

            xhr.send(new URLSearchParams(dataToSend).toString());
        },

        replaceUrls(config = null) {
            let targetDomain = this.vars.store_url;

            // the caller's object is the stored state, don't mutate it
            config = Object.assign({}, config || {});

            if (config.__aff_id__) {
                config[this.vars.aff_param] = config.__aff_id__;
                delete config.__aff_id__;
            }

            if (!this.vars.send_refer_url) {
                // may still be in storage from before the filter was turned off
                delete config.refer_url;
            }

            this.appendQueryParams(targetDomain, config);
        },
        appendQueryParams(baseUrl, queryParams) {
            const links = document.querySelectorAll(`a[href*="${baseUrl}"]`);
            const paramsToAppend = new URLSearchParams(queryParams);
            const replacableParam = this.vars.aff_param;

            links.forEach(link => {
                try {
                    const url = new URL(link.href);
                    if (url.origin === baseUrl) {
                        // Get existing parameters
                        const existingParams = new URLSearchParams(url.search);

                        existingParams.delete(this.vars.aff_param);
                        existingParams.delete('visit_id');

                        // Append new parameters if they don't exist
                        for (const [key, value] of paramsToAppend) {
                            if (!existingParams.has(key)) {
                                existingParams.append(key, value);
                            }
                        }

                        // Update href with new parameters
                        url.search = existingParams.toString();
                        link.href = url.toString();
                    }
                } catch (e) {

                }
            });
        }
    };
    fluentAff.boot();
});
