(function () {
    'use strict';

    angular.module('oplus.app').controller('AppletMgmtJobsCtrl', AppletMgmtJobsCtrl);

    AppletMgmtJobsCtrl.$inject = ['$stateParams'];

    function AppletMgmtJobsCtrl($stateParams) {
        this.appletCode = $stateParams.appletCode;
    }
})();
