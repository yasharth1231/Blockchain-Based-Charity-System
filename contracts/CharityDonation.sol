// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CharityDonation {
    struct Campaign {
        address payable owner;
        uint256 goalWei;
        uint256 raisedWei;
        bool active;
    }

    uint256 public campaignCount;
    mapping(uint256 => Campaign) public campaigns;

    event CampaignCreated(uint256 indexed id, address indexed owner, uint256 goalWei);
    event DonationReceived(uint256 indexed id, address indexed from, uint256 amountWei, uint256 newRaisedWei);
    event CampaignEnded(uint256 indexed id, bool success);
    event Withdrawal(uint256 indexed id, address indexed to, uint256 amountWei);

    modifier onlyOwner(uint256 _id) {
        require(campaigns[_id].owner == msg.sender, "Not campaign owner");
        _;
    }

    function createCampaign(uint256 _goalWei) external returns (uint256) {
        require(_goalWei > 0, "Goal must be > 0");
        campaignCount += 1;
        campaigns[campaignCount] = Campaign(payable(msg.sender), _goalWei, 0, true);
        emit CampaignCreated(campaignCount, msg.sender, _goalWei);
        return campaignCount;
    }

    function donate(uint256 _id) external payable {
        Campaign storage c = campaigns[_id];
        require(c.active, "Campaign inactive");
        require(msg.value > 0, "No ether sent");
        c.raisedWei += msg.value;
        emit DonationReceived(_id, msg.sender, msg.value, c.raisedWei);
    }

    function endCampaign(uint256 _id) external onlyOwner(_id) {
        Campaign storage c = campaigns[_id];
        require(c.active, "Already ended");
        c.active = false;
        bool success = c.raisedWei >= c.goalWei;
        emit CampaignEnded(_id, success);
    }

    function withdraw(uint256 _id) external onlyOwner(_id) {
        Campaign storage c = campaigns[_id];
        uint256 amount = address(this).balance;
        require(amount > 0, "Nothing to withdraw");
        (bool ok, ) = c.owner.call{value: amount}("");
        require(ok, "Withdraw failed");
        emit Withdrawal(_id, c.owner, amount);
    }
}
