(function ($) {
    'use strict';

    /**
     * @param props {string}
     *
     */
    angular.module('oplus.udp').component('udpWidgetInteractionEventConfig', {
        bindings: {
            props: '='
        },
        templateUrl: 'app/modules/udp/helper/widget-interaction-event-config.html',
        controller: ['$scope', function ($scope) {
        }]
    });
})(jQuery);
