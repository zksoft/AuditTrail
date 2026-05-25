// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract AuditTrail {
    struct Log {
        address actor;
        string action;
        string subject;
        string details;
        uint256 timestamp;
    }

    Log[] public trail;
    mapping(address => uint256[]) private myLogs;

    function log(string calldata action, string calldata subject, string calldata details) external returns (uint256) {
        uint256 id = trail.length;
        trail.push(Log(msg.sender, action, subject, details, block.timestamp));
        myLogs[msg.sender].push(id);
        return id;
    }

    function getLog(uint256 id) external view returns (Log memory) { return trail[id]; }
    function getMyTrail() external view returns (uint256[] memory) { return myLogs[msg.sender]; }

    function getRecent(uint256 count) external view returns (Log[] memory) {
        uint256 total = trail.length;
        uint256 n = count > total ? total : count;
        Log[] memory result = new Log[](n);
        for (uint256 i = 0; i < n; i++) result[i] = trail[total - 1 - i];
        return result;
    }

    function totalLogs() external view returns (uint256) { return trail.length; }
}
