
(function () {
        'use strict';
        var app = angular.module('oplus.mac');

        app.service('macService', macService);

        macService.$inject = ['currentUser', '$uibModal', 'messageApi'];

        /**
         * @ngdoc service
         * @name MacService
         * @param currentUser {currentUser}
         * @param $uibModal
         * @param MessageApi
         */
        function macService(currentUser, $uibModal, messageApi) {
            var that = this;

            // Data operation
            this.fetchNewMessagesCount = messageApi.fetchNewMessagesCount;
            this.fetchMessages = messageApi.fetchMessages;
            this.handleMessage = messageApi.handleMessage;
        }
    }
)();
