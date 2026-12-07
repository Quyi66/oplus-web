(function () {
    'use strict';

    angular.module('oplus.adm').controller('admCtrl', admCtrl);

    admCtrl.$inject = ['tenantUtil'];

    function admCtrl(tenantUtil) {
        var vm = this;

        vm.isOplusAdminUI = tenantUtil.isOplusAdminUI();
    }
})();
