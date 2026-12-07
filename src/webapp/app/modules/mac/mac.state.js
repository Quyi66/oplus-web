(function () {
    'use strict';

    angular.module('oplus.mac').config(['$stateProvider',
        function ($stateProvider) {
            configRoutes($stateProvider);
        }]);

    function configRoutes($stateProvider) {
        $stateProvider
            // .state('app.mac', {
            //     url: '/gfs',
            //     views: {
            //         'mainView': {
            //             templateUrl: 'app/modules/gfs/gfs-index.html'
            //         }
            //     }
            // })
        ;
    }
})();
