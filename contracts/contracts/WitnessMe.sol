// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract WitnessMe {
    struct Declaration {
        address declarer;
        string action;
        string details;
        uint256 witnessCount;
        uint256 createdAt;
    }

    Declaration[] public declarations;
    mapping(uint256 => mapping(address => bool)) public hasWitnessed;
    mapping(address => uint256[]) private myDeclarations;

    function declare(string calldata action, string calldata details) external returns (uint256) {
        uint256 id = declarations.length;
        declarations.push(Declaration(msg.sender, action, details, 0, block.timestamp));
        myDeclarations[msg.sender].push(id);
        return id;
    }

    function witness(uint256 id) external {
        require(declarations[id].declarer != msg.sender, "Can't witness own");
        require(!hasWitnessed[id][msg.sender], "Already witnessed");
        hasWitnessed[id][msg.sender] = true;
        declarations[id].witnessCount++;
    }

    function getRecent(uint256 count) external view returns (Declaration[] memory) {
        uint256 total = declarations.length;
        uint256 n = count > total ? total : count;
        Declaration[] memory result = new Declaration[](n);
        for (uint256 i = 0; i < n; i++) result[i] = declarations[total - 1 - i];
        return result;
    }

    function getDeclaration(uint256 id) external view returns (Declaration memory) { return declarations[id]; }
    function getMyDeclarations() external view returns (uint256[] memory) { return myDeclarations[msg.sender]; }
    function totalDeclarations() external view returns (uint256) { return declarations.length; }
}
