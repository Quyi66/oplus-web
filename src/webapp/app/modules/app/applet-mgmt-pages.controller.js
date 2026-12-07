(function () {
    'use strict';

    angular.module('oplus.app').controller('AppletMgmtPagesCtrl', AppletMgmtPagesCtrl);

    AppletMgmtPagesCtrl.$inject = ['$stateParams'];

    function AppletMgmtPagesCtrl($stateParams) {
        this.appletCode = $stateParams.appletCode;
    }
})();
