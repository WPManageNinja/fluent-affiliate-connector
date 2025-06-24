<template>
    <div class="fbeta_dashboard">
        <div class="fluent_header">
            <h1 style="margin-bottom: 10px;">
                FluentAffiliate Connector
                <el-tag type="success">{{ appVars.version }}</el-tag>
            </h1>
            <p>Connect this site with your main website and start offer affiliate tracking for this website as well.</p>
        </div>
        <div class="fluent_content">
            <el-skeleton v-if="loading" :animated="true" :rows="10"/>
            <div v-else-if="settings">
                <div v-if="settings.status != 'yes'" class="fluent_setup_instruction">
                    <p>
                        Please go to your Main website -> FluentAffiliate -> Settings -> Domain Management And generate
                        a token and paste here.
                    </p>
                    <p>
                        <strong>Note:</strong> This site will be connected with your main website and you will be able
                        to track affiliate clicks and conversions from this site as well.
                    </p>

                    <el-form label-position="top" v-model="settings">
                        <el-form-item label="This site config (Copy this code and paste in your main site)">
                            <el-input size="large" :disabled="true" v-model="clientConfig">
                                <template #append>
                                    <el-button @click="copyCode(clientConfig)">Copy</el-button>
                                </template>
                            </el-input>
                        </el-form-item>
                        <el-form-item label="Connection Token from Main Website">
                            <el-input v-model="serverConfig" type="textarea"
                                      placeholder="Provide Auth Config from Main website"></el-input>
                        </el-form-item>
                        <el-form-item>
                            <el-button :disabled="saving" :loading="saving" @click="addToken()" size="large" type="success">
                                Validate Token and Enable Connection
                            </el-button>
                        </el-form-item>
                    </el-form>
                </div>

                <div v-else>
                    <h3>
                        Your site is connected with {{ settings.store_url }}
                        <el-button @click="disconnectSite()" type="danger" size="small" plain>disconnect</el-button>
                    </h3>
                    <p>
                        Your affiliates now track affiliate clicks and conversions from this site as well. Please go to
                        your main website and add description and logo for this site so your affiliates can promote this
                        site as well.
                    </p>
                </div>
            </div>
        </div>
    </div>
</template>

<script type="text/babel">

export default {
    name: 'Dashboard',
    data() {
        return {
            settings: null,
            saving: false,
            loading: false,
            clientConfig: '',
            serverConfig: ''
        }
    },
    methods: {
        getSettings() {
            this.loading = true;
            this.$get('settings')
                .then(response => {
                    this.settings = response.settings;
                    this.clientConfig = response.client_config;
                })
                .catch(error => {
                    this.$handleError(error);
                })
                .finally(() => {
                    this.loading = false;
                });
        },
        updateSettings() {
            this.saving = true;
            this.$post('save-settings', {settings: this.settings})
                .then(response => {
                    this.$notify.success(response.message);
                    this.getSettings();
                })
                .catch(error => {
                    this.$handleError(error);
                })
                .finally(() => {
                    this.saving = false;
                });
        },
        disconnectSite() {
            let response = window.prompt('Are you sure you want to disconnect this site? Type "yes" to confirm.', '');
            if (response === 'yes') {
                this.settings.disconnect = 'yes';
                this.updateSettings();
            }
        },
        addToken() {
            this.saving = true;
            this.$post('save-token', {
                token: this.serverConfig
            })
                .then(response => {
                    this.$notify.success(response.message);
                    this.getSettings();
                })
                .catch(error => {
                    this.$handleError(error);
                })
                .finally(() => {
                    this.saving = false;
                });
        },
        copyCode(code) {
            navigator.clipboard.writeText(code).then(() => {
                this.$notify.success('Code copied to clipboard');
            }).catch(err => {
                this.$notify.error('Failed to copy code: ' + err);
            });
        }
    },
    mounted() {
        this.getSettings();
    },
    created() {
        jQuery('.update-nag,.notice, #wpbody-content > .updated, #wpbody-content > .error').remove();
    }
}
</script>
