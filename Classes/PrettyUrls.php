<?php

namespace FluentAffiliateConnector\Classes;

class PrettyUrls
{
    protected $connector;

    public function __construct()
    {
        $this->connector = new Connector();
    }

    public function handle()
    {
        add_action('template_redirect', [$this, 'handleRedirect']);
    }

    public function handleRedirect()
    {
        $settings = $this->connector->getSettings();
        $referralVariable = $settings['param_key'] ?? 'ref';

        $uri       = trim(sanitize_text_field($_SERVER['REQUEST_URI']), '/');
        $uriParts = explode('/', $uri);


        // Look for /ref/username anywhere in the path
        $refIndex = array_search($referralVariable, $uriParts, true);

        if ($refIndex !== false && isset($uriParts[$refIndex + 1])) {

            $referralId = sanitize_text_field($uriParts[$refIndex + 1]);

            // Remove referral variable + ID
            unset($uriParts[$refIndex], $uriParts[$refIndex + 1]);

            // Rebuild clean path
            $newPart = array_values(array_filter($uriParts));
            $newPath  = '/' . implode('/', $newPart);

            if ($newPath === '/') {
                $newPath = '';
            }

            // Start with base URL
            $redirectUrl = home_url($newPath);

            // Merge query args dynamically
            $queryArgs = array_merge( wp_parse_args($_SERVER['QUERY_STRING']), [ $referralVariable => $referralId ]);

            $redirectUrl = add_query_arg($queryArgs, $redirectUrl);

            // Permanent SEO-friendly redirect
            wp_safe_redirect($redirectUrl, 301);
            exit;
        }
    }
}
